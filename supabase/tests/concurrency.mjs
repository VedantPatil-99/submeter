import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { SQL } from "bun";

const connection = process.env.SUBMETER_TEST_DATABASE_URL;
if (connection) {
  const url = new URL(connection);
  assert(
    ["127.0.0.1", "localhost", "[::1]"].includes(url.hostname) &&
      url.pathname === "/submeter_test",
    "Use a local disposable database named submeter_test.",
  );
  const sql = new SQL({ url: connection, max: 18 });
  try {
    await verify(sql);
  } finally {
    await sql.close();
  }
} else {
  console.log(
    "Skipped Postgres concurrency checks. Set SUBMETER_TEST_DATABASE_URL for a disposable local database.",
  );
}

async function verify(sql) {
  const [empty] = await sql`
    select not exists(select 1 from public.budget_ledger)
      and not exists(select 1 from public.rate_limits)
      and not exists(select 1 from public.email_attempts)
      and not exists(select 1 from public.leads)
      and not exists(select 1 from public.reports) as safe
  `;
  assert.equal(empty.safe, true, "Run against a fresh migrated test database.");

  const [permissions] = await sql`
    select has_function_privilege('anon', 'public.reserve_intake(uuid,text)', 'EXECUTE') as anon_reserve,
      has_function_privilege('authenticated', 'public.read_report(uuid)', 'EXECUTE') as auth_read,
      has_table_privilege('anon', 'public.reports', 'SELECT') as anon_read,
      has_table_privilege('service_role', 'public.reports', 'UPDATE') as service_update
  `;
  assert.deepEqual(Object.values(permissions), [false, false, false, false]);

  const asService = (operation) =>
    sql.begin(async (tx) => {
      await tx`set local role service_role`;
      return operation(tx);
    });
  const hash = "a".repeat(64);
  const otherHash = "b".repeat(64);
  const reserve = (id, fingerprint = hash) =>
    asService(async (tx) => {
      const [row] =
        await tx`select public.reserve_intake(${id}::uuid, ${fingerprint}) as status`;
      return row.status;
    });
  const settle = (id, charge, violation = false) =>
    asService(async (tx) => {
      const [row] =
        await tx`select public.settle_intake(${id}::uuid, ${charge}::integer, ${violation}) as status`;
      return row.status;
    });

  const initial = Array.from({ length: 14 }, randomUUID);
  assert(
    (await Promise.all(initial.map((id) => reserve(id)))).every(
      (status) => status === "reserved",
    ),
  );
  const candidates = Array.from({ length: 4 }, randomUUID);
  const outcomes = await Promise.all(candidates.map((id) => reserve(id)));
  assert.deepEqual(outcomes.toSorted(), [
    "capped",
    "capped",
    "capped",
    "reserved",
  ]);
  const winner = candidates[outcomes.indexOf("reserved")];
  assert.equal(await reserve(winner), "duplicate");
  assert.equal(await reserve(winner, otherHash), "conflict");
  await sql`update public.budget_ledger set authorized_at = clock_timestamp() - interval '48 hours' where attempt_id = ${initial[0]}`;
  assert.equal(
    await reserve(randomUUID()),
    "capped",
    "An old unresolved hold still counts",
  );
  assert.equal(await settle(winner, 0), "settled");
  assert.equal(await settle(winner, 0), "duplicate");
  assert.equal(await settle(winner, 80), "conflict");
  const replacement = randomUUID();
  assert.equal(await reserve(replacement), "reserved");

  assert.equal(await settle(replacement, 318323), "settled");
  await sql`update public.budget_ledger set settled_at = clock_timestamp() - interval '24 hours' + interval '1 minute' where attempt_id = ${replacement}`;
  assert.equal(await reserve(randomUUID()), "capped");
  await sql`update public.budget_ledger set settled_at = clock_timestamp() - interval '24 hours' where attempt_id = ${replacement}`;
  const last = randomUUID();
  assert.equal(
    await reserve(last),
    "reserved",
    "A settlement at the 24-hour cutoff is excluded",
  );
  assert.equal(await settle(last, null, true), "violation");
  assert.equal(await reserve(randomUUID()), "paused");

  const admit = (action, subject = hash) =>
    asService(async (tx) => {
      const [row] =
        await tx`select public.admit_rate(${action}, ${subject}) as result`;
      return row.result;
    });
  const rate = await Promise.all(
    Array.from({ length: 6 }, () => admit("intake")),
  );
  assert.equal(rate.filter(({ status }) => status === "allowed").length, 5);
  const limited = rate.find(({ status }) => status === "limited");
  assert(limited?.retryAfter >= 599 && limited.retryAfter <= 600);
  assert.equal((await admit("lead")).status, "allowed");
  await sql`insert into public.rate_limits (action, subject_digest, admitted_at)
    select 'intake', ${otherHash}, clock_timestamp() - interval '1 hour' from generate_series(1, 20)`;
  assert.equal((await admit("intake", otherHash)).status, "limited");

  const publish = (key, fingerprint = hash, cta = "meterline-call") =>
    asService(async (tx) => {
      const [row] =
        await tx`select public.publish_report(${key}::uuid, ${fingerprint}, '{}'::jsonb, ${cta}) as result`;
      return row.result;
    });
  const publishKey = randomUUID();
  const publications = await Promise.all([
    publish(publishKey),
    publish(publishKey),
  ]);
  assert.deepEqual(publications.map(({ status }) => status).sort(), [
    "created",
    "replayed",
  ]);
  const [{ id: reportId }] = publications;
  assert.equal(publications[1].id, reportId);
  assert.equal((await publish(publishKey, otherHash)).status, "conflict");

  const claim = (key, report = reportId, options = {}) =>
    asService(async (tx) => {
      const {
        intent = "report_email",
        recipient = hash,
        fingerprint = hash,
        provider = "ses",
      } = options;
      const [row] =
        await tx`select public.submit_lead(${key}::uuid, ${fingerprint}, ${intent},
      'smoke@example.com', ${report}::uuid, null, null, null, ${recipient}, ${provider}) as result`;
      return row.result;
    });
  const finish = (id, status, messageId = null) =>
    asService(async (tx) => {
      const [row] =
        await tx`select public.finish_email(${id}::uuid, ${status}, ${messageId}) as ok`;
      return row.ok;
    });
  const emailKey = randomUUID();
  const pair = await Promise.all([claim(emailKey), claim(emailKey)]);
  assert.deepEqual(pair.map(({ status }) => status).sort(), [
    "dispatch",
    "pending",
  ]);
  const first = pair.find(({ status }) => status === "dispatch");
  assert.equal(
    await finish(first.attemptId, "accepted", "test-ses-message"),
    true,
  );
  assert.equal(
    await finish(first.attemptId, "accepted", "test-ses-message"),
    true,
  );
  assert.equal((await claim(emailKey)).status, "accepted");
  assert.equal(
    (await claim(emailKey, reportId, { fingerprint: otherHash })).status,
    "conflict",
  );
  assert.equal((await claim(randomUUID())).status, "limited");

  const nextReport = await publish(randomUUID(), hash, "save-share");
  assert.equal(
    (await claim(randomUUID(), nextReport.id, { intent: "meterline_call" }))
      .status,
    "ineligible",
  );
  assert.equal(
    (await claim(randomUUID(), reportId, { intent: "meterline_call" })).status,
    "saved",
  );
  const failed = await claim(randomUUID(), nextReport.id);
  assert.equal(failed.status, "dispatch");
  assert.equal(await finish(failed.attemptId, "failed"), true);
  const retry = await claim(randomUUID(), nextReport.id);
  assert.equal(retry.status, "dispatch");
  assert.equal(await finish(retry.attemptId, "uncertain"), true);
  assert.equal((await claim(randomUUID(), nextReport.id)).status, "pending");
  const anotherReport = await publish(randomUUID());
  assert.equal((await claim(randomUUID(), anotherReport.id)).status, "limited");
  assert.equal(
    (await claim(randomUUID(), anotherReport.id, { provider: null })).status,
    "off",
  );

  await sql`update public.reports set created_at = statement_timestamp() - interval '2161 hours',
    expires_at = statement_timestamp() - interval '1 hour' where id = ${reportId}`;
  const [expired] = await asService(
    (tx) => tx`select public.read_report(${reportId}::uuid) as report`,
  );
  assert.equal(expired.report, null);
  assert.equal((await claim(randomUUID(), reportId)).status, "missing");
  console.log(
    "Passed Postgres lock, budget, permissions, idempotency, expiry, and email cooldown checks.",
  );
}
