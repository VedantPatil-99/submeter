import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { createServer } from "node:net";
import { setTimeout } from "node:timers/promises";

const activeId = "323de2c0-ad13-4b64-a42a-e8073687dc79";
const expiredId = "577be4c7-79c8-4ea2-b571-026c87be77a4";
const missingId = "b17704a1-3429-4c7a-84e8-27c912a9feb0";
const databaseOrigin = "https://submeter-http-test.invalid";

function snapshot(id, expiresAt) {
  const skuId = "ministral-3b-2512";
  const monthlyCost = "25";
  const stages = Object.fromEntries(
    ["starting", "modelChange", "batch", "cache"].map((stage) => [
      stage,
      monthlyCost,
    ]),
  );
  const contributions = {
    replacement: "0",
    routing: "0",
    batch: "0",
    cache: "0",
  };
  return {
    id,
    createdAt: new Date(expiresAt - 90 * 24 * 60 * 60_000).toISOString(),
    expiresAt: new Date(expiresAt).toISOString(),
    snapshot: {
      schemaVersion: "1",
      catalogCheckedOn: "2026-12-17",
      workload: [
        {
          skuId,
          requestsPerMonth: 500_000,
          inputTokens: 400,
          outputTokens: 100,
          task: "classification",
          quality: "cheapest",
          repeatedPrefixPercent: 0,
          batchablePercent: 0,
          includeRouting: true,
        },
      ],
      models: [{ skuId, label: "Ministral 3 3B", billingHost: "Mistral" }],
      estimate: {
        engineVersion: "1",
        catalogVersion: "2026-12-17.1",
        currentMonthly: monthlyCost,
        optimizedMonthly: monthlyCost,
        monthlySavings: "0",
        annualSavings: "0",
        cta: "price-drop",
        meterline: {
          discountPercent: 20,
          additionalMonthlySavings: "5",
          monthlyCost: "20",
        },
        stages,
        contributions,
        lines: [
          {
            stages,
            contributions,
            monthlySavings: "0",
            routingEligible: false,
            replacements: [],
            incumbent: {
              skuId,
              monthlyCost,
              optimizedMonthlyCost: monthlyCost,
              tier: "economy",
            },
            plan: {
              kind: "keep",
              reason: "Retain the current model.",
              allocations: [
                {
                  skuId,
                  branch: "all",
                  requests: "500000",
                  slices: [
                    {
                      timing: "immediate",
                      requests: "500000",
                      mode: "on-demand",
                    },
                  ],
                },
              ],
            },
          },
        ],
      },
    },
  };
}

if (process.env.SUBMETER_HTTP_FIXTURES === "true") {
  const realFetch = globalThis.fetch;
  globalThis.fetch = async (input, init) => {
    const request = new Request(input, init);
    const url = new URL(request.url);
    if (url.origin !== databaseOrigin) return realFetch(input, init);
    assert.equal(url.pathname, "/rest/v1/rpc/read_report");
    const { p_id: id } = await request.json();
    if (id === activeId)
      return Response.json(snapshot(id, Date.now() + 60 * 60_000));
    // Return the expired row to exercise the application's expiry check as well.
    if (id === expiredId)
      return Response.json(snapshot(id, Date.now() - 60_000));
    return Response.json(null);
  };
} else {
  // Run after bunx --no-install next build.
  const socket = createServer();
  await new Promise((resolve) => socket.listen(0, "127.0.0.1", resolve));
  const { port } = socket.address();
  await new Promise((resolve) => socket.close(resolve));
  const origin = `http://127.0.0.1:${port}`;
  const child = spawn(
    process.execPath,
    [
      "--import",
      import.meta.url,
      "node_modules/next/dist/bin/next",
      "start",
      "--hostname",
      "127.0.0.1",
      "--port",
      String(port),
    ],
    {
      env: {
        ...process.env,
        SUBMETER_HTTP_FIXTURES: "true",
        SUPABASE_URL: databaseOrigin,
        SUPABASE_SECRET_KEY: "fixture-only",
        NEXT_PUBLIC_SITE_URL: "https://submeter.dpdns.org",
      },
      stdio: "inherit",
    },
  );

  try {
    let ready = false;
    for (let attempt = 0; attempt < 60 && !ready; attempt += 1) {
      assert.equal(
        child.exitCode,
        null,
        "Next.js exited before serving requests",
      );
      ready = await fetch(origin, { signal: AbortSignal.timeout(2_000) }).then(
        async (response) => {
          await response.body?.cancel();
          return response.ok;
        },
        () => false,
      );
      if (!ready) await setTimeout(500);
    }
    assert.ok(ready, "Next.js did not start");

    const failures = [];
    for (const [id, expected] of [
      ["invalid-id", 404],
      [missingId, 404],
      [expiredId, 404],
      [activeId, 200],
    ]) {
      for (const suffix of ["", "/opengraph-image"]) {
        const path = `/r/${id}${suffix}`;
        const response = await fetch(`${origin}${path}`, {
          redirect: "manual",
          signal: AbortSignal.timeout(10_000),
        });
        if (response.status !== expected)
          failures.push(
            `${path}: expected ${expected}, received ${response.status}`,
          );
        if (expected === 200 && response.ok) {
          if (suffix) {
            assert.match(
              response.headers.get("content-type") ?? "",
              /^image\/png/,
            );
            assert.equal(
              Buffer.from(await response.arrayBuffer())
                .subarray(0, 8)
                .toString("hex"),
              "89504e470d0a1a0a",
            );
          } else {
            assert.match(
              await response.text(),
              /Submeter LLM cost savings report/,
            );
          }
        } else {
          await response.body?.cancel();
        }
      }
    }
    assert.deepEqual(failures, []);
    console.log(
      "Report pages and social images returned the expected HTTP status for all four IDs.",
    );
  } finally {
    child.kill();
  }
}
