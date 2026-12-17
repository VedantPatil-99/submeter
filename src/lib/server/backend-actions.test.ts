import { randomUUID } from "node:crypto";
import { expect, test, vi } from "vitest";
import { CATALOG_CHECKED_ON, CATALOG_VERSION } from "../../data/models";
import { calculateWorkload, COST_ENGINE_VERSION } from "../cost-engine";
import { toPublicReportDto } from "../public-report";
import { WORKLOAD_SCHEMA_VERSION } from "../workload-schema";
import { createLeadHandler, type LeadDependencies } from "./lead-handler";
import { createReportHandler, type ReportDependencies } from "./report-handler";

const origin = "https://submeter.dpdns.org";
const env = {
  NODE_ENV: "production",
  SITE_URL: origin,
  EMAIL_HMAC_SECRET: "local-test-recipient-abcdef0123456789",
  IP_HMAC_SECRET: "local-test-subject-0123456789abcdef",
};
const reportId = "323de2c0-ad13-4b64-a42a-e8073687dc79";
const expiresAt = "2027-03-17T19:40:00Z";
const publishedAt = "2026-12-17T19:40:00Z";
const workload = {
  skuId: "gemini-4-carbon",
  requestsPerMonth: 1_000,
  inputTokens: 4_000,
  outputTokens: 1_000,
  task: "classification",
  quality: "frontier",
} as const;
const publication = {
  schemaVersion: WORKLOAD_SCHEMA_VERSION,
  engineVersion: COST_ENGINE_VERSION,
  catalogVersion: CATALOG_VERSION,
  lines: [workload],
};

function post(
  path: string,
  body: unknown,
  key = randomUUID(),
  caller = origin,
) {
  return new Request(new URL(path, origin), {
    method: "POST",
    headers: {
      "Idempotency-Key": key,
      "Content-Type": "application/json",
      origin: caller,
      "x-vercel-forwarded-for": "203.0.113.9",
    },
    body: JSON.stringify(body),
  });
}

test("publishes a recomputed report and deduplicates equivalent normalized inputs", async () => {
  const key = randomUUID();
  let value: string | undefined;
  const publish = vi
    .fn<ReportDependencies["publish"]>()
    .mockImplementation(async (_key, fingerprint) => {
      if (value)
        return value === fingerprint
          ? { status: "replayed", id: reportId, expiresAt }
          : { status: "conflict" };
      value = fingerprint;
      return { status: "created", id: reportId, expiresAt };
    });
  const handler = createReportHandler({
    env,
    publish,
    admit: async () => ({ status: "allowed" }),
  });

  const first = await handler(post("/api/reports", publication, key));
  expect(first.status).toBe(201);
  await expect(first.json()).resolves.toEqual({
    id: reportId,
    url: `${origin}/r/${reportId}`,
    expiresAt,
  });
  expect(publish.mock.calls[0]?.[2]).toMatchObject({
    estimate: { currentMonthly: "36" },
    workload: [
      { includeRouting: true, repeatedPrefixPercent: 0, batchablePercent: 0 },
    ],
  });
  const defaults = {
    ...publication,
    lines: [
      {
        ...workload,
        includeRouting: true,
        repeatedPrefixPercent: 0,
        batchablePercent: 0,
      },
    ],
  };
  expect((await handler(post("/api/reports", defaults, key))).status).toBe(200);
  const conflict = await handler(
    post(
      "/api/reports",
      { ...publication, lines: [{ ...workload, inputTokens: 4_001 }] },
      key,
    ),
  );
  expect(conflict.status).toBe(409);
  await expect(conflict.json()).resolves.toMatchObject({
    error: { code: "REPORT_IDEMPOTENCY_CONFLICT" },
  });
});

test("rejects stale versions, personal fields, foreign origins, and expired publication replays", async () => {
  const publish = vi
    .fn<ReportDependencies["publish"]>()
    .mockResolvedValue({ status: "missing" });
  const handler = createReportHandler({
    env,
    publish,
    admit: async () => ({ status: "allowed" }),
  });

  expect(
    (
      await handler(
        post("/api/reports", { ...publication, engineVersion: "old" }),
      )
    ).status,
  ).toBe(409);
  expect(
    (
      await handler(
        post("/api/reports", { ...publication, email: "visitor@example.com" }),
      )
    ).status,
  ).toBe(400);
  expect(
    (
      await handler(
        post(
          "/api/reports",
          publication,
          randomUUID(),
          "https://other.example",
        ),
      )
    ).status,
  ).toBe(400);
  expect((await handler(post("/api/reports", publication))).status).toBe(404);
  expect(publish).toHaveBeenCalledTimes(1);
});

test("projects saved report fields and strips PII at every depth, including at the expiry boundary", () => {
  const internal = {
    email: "visitor@example.com",
    company: "Hidden Company",
    role: "Hidden Role",
    spendBand: "Hidden Band",
    description: "Private raw description",
  };
  const estimate = calculateWorkload([workload]);
  const snapshot = {
    ...internal,
    schemaVersion: WORKLOAD_SCHEMA_VERSION,
    catalogCheckedOn: CATALOG_CHECKED_ON,
    workload: [{ ...workload, ...internal }],
    models: [
      {
        skuId: workload.skuId,
        label: "Gemini 4 Carbon",
        billingHost: "Google",
        ...internal,
      },
    ],
    estimate: {
      ...estimate,
      ...internal,
      lines: estimate.lines.map((line) => ({
        ...line,
        ...internal,
        incumbent: { ...line.incumbent, ...internal },
        plan: {
          ...line.plan,
          ...internal,
          allocations: line.plan.allocations.map((allocation) => ({
            ...allocation,
            ...internal,
            slices: allocation.slices.map((slice) => ({
              ...slice,
              ...internal,
            })),
          })),
        },
      })),
    },
  };
  const row = {
    id: reportId,
    createdAt: publishedAt,
    expiresAt,
    snapshot,
    ...internal,
  };
  const dto = toPublicReportDto(row, Date.parse(expiresAt) - 1);
  expect(dto?.snapshot.estimate.currentMonthly).toBe("36");
  expect(dto?.snapshot.workload[0]?.skuId).toBe("gemini-4-carbon");
  for (const [key, value] of Object.entries(internal)) {
    expect(JSON.stringify(dto)).not.toContain(`"${key}"`);
    expect(JSON.stringify(dto)).not.toContain(value);
  }
  expect(toPublicReportDto(row, Date.parse(expiresAt))).toBeNull();
});

function leadDeps(overrides: Partial<LeadDependencies> = {}) {
  return {
    env,
    admit: vi
      .fn<LeadDependencies["admit"]>()
      .mockResolvedValue({ status: "allowed" }),
    claim: vi.fn<LeadDependencies["claim"]>(),
    finish: vi.fn<LeadDependencies["finish"]>().mockResolvedValue(true),
    send: vi.fn<LeadDependencies["send"]>(),
    ...overrides,
  };
}

const emailRequest = {
  intent: "report_email",
  reportId,
  email: "Example@Example.COM",
};

test("uses the canonical link and dispatches only when the database grants a fresh attempt", async () => {
  const deps = leadDeps();
  vi.mocked(deps.claim)
    .mockResolvedValueOnce({ status: "dispatch", attemptId: reportId })
    .mockResolvedValueOnce({ status: "accepted" });
  vi.mocked(deps.send).mockResolvedValue({
    status: "accepted",
    messageId: "ses-message",
  });
  const handler = createLeadHandler(deps);
  const key = randomUUID();

  const first = await handler(post("/api/leads", emailRequest, key));
  await expect(first.json()).resolves.toEqual({
    status: "email_requested",
    reportUrl: `${origin}/r/${reportId}`,
  });
  expect((await handler(post("/api/leads", emailRequest, key))).status).toBe(
    200,
  );
  expect(deps.send).toHaveBeenCalledTimes(1);
  expect(deps.send).toHaveBeenCalledWith(
    "ses",
    "example@example.com",
    `${origin}/r/${reportId}`,
  );
  expect(deps.finish).toHaveBeenCalledWith(reportId, {
    status: "accepted",
    messageId: "ses-message",
  });
  expect(vi.mocked(deps.claim).mock.calls[0]?.[3]).toMatch(/^[a-f0-9]{64}$/);
});

test.each(["returns false", "throws"] as const)(
  "returns the email acceptance when recording it %s",
  async (failure) => {
    const deps = leadDeps();
    vi.mocked(deps.claim).mockResolvedValue({
      status: "dispatch",
      attemptId: reportId,
    });
    vi.mocked(deps.send).mockResolvedValue({
      status: "accepted",
      messageId: "ses-message",
    });
    if (failure === "throws") {
      vi.mocked(deps.finish).mockImplementation(() => {
        throw new Error("private database detail");
      });
    } else {
      vi.mocked(deps.finish).mockResolvedValue(false);
    }
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    try {
      const response = await createLeadHandler(deps)(
        post("/api/leads", emailRequest),
      );
      expect(response.status).toBe(200);
      await expect(response.json()).resolves.toEqual({
        status: "email_requested",
        reportUrl: `${origin}/r/${reportId}`,
      });
      expect(warn.mock.calls).toEqual([
        ["Could not record the provider's email acceptance."],
      ]);
    } finally {
      warn.mockRestore();
    }
  },
);

test.each([
  ["failed", 502],
  ["uncertain", 202],
] as const)(
  "keeps the report link usable after an email outcome of %s",
  async (status, expected) => {
    const deps = leadDeps();
    vi.mocked(deps.claim)
      .mockResolvedValueOnce({ status: "dispatch", attemptId: reportId })
      .mockResolvedValueOnce({ status });
    vi.mocked(deps.send).mockResolvedValue({ status });
    const handler = createLeadHandler(deps);
    const key = randomUUID();
    const response = await handler(post("/api/leads", emailRequest, key));
    expect(response.status).toBe(expected);
    await expect(response.json()).resolves.toMatchObject({
      reportUrl: `${origin}/r/${reportId}`,
    });
    expect((await handler(post("/api/leads", emailRequest, key))).status).toBe(
      expected,
    );
    expect(deps.send).toHaveBeenCalledTimes(1);
  },
);

test("preserves the report link in off mode and stores independent non-email intents", async () => {
  const deps = leadDeps({ env: { ...env, EMAIL_PROVIDER: "off" } });
  vi.mocked(deps.claim)
    .mockResolvedValueOnce({ status: "off" })
    .mockResolvedValue({ status: "saved" });
  const handler = createLeadHandler(deps);

  const response = await handler(post("/api/leads", emailRequest));
  expect(response.status).toBe(503);
  await expect(response.json()).resolves.toMatchObject({
    reportUrl: `${origin}/r/${reportId}`,
  });
  for (const intent of ["price_drop_waitlist", "meterline_call"]) {
    const result = await handler(
      post("/api/leads", { ...emailRequest, intent }),
    );
    await expect(result.json()).resolves.toEqual({ status: "saved" });
  }
  expect(deps.send).not.toHaveBeenCalled();
});

test.each([
  [{ status: "conflict" }, 409],
  [{ status: "missing" }, 404],
  [{ status: "ineligible" }, 400],
  [{ status: "limited", retryAfter: 25 }, 429],
] as const)(
  "maps a lead admission response to safe HTTP status %#",
  async (status, expected) => {
    const deps = leadDeps();
    vi.mocked(deps.claim).mockResolvedValue(status);
    const response = await createLeadHandler(deps)(
      post("/api/leads", emailRequest),
    );
    expect(response.status).toBe(expected);
    if (status.status === "limited")
      expect(response.headers.get("Retry-After")).toBe("25");
    expect(deps.send).not.toHaveBeenCalled();
  },
);
