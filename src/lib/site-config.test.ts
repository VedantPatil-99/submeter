import { expect, test } from "vitest";
import {
  DEFAULT_SUPPORT_EMAIL,
  getCanonicalSiteUrl,
  getSupportEmail,
} from "./site-config";

test("getSupportEmail returns trimmed SUPPORT_EMAIL when set", () => {
  expect(getSupportEmail({ SUPPORT_EMAIL: " help@submeter.dpdns.org " })).toBe(
    "help@submeter.dpdns.org",
  );
});

test("getSupportEmail falls back to default when unset or blank", () => {
  expect(getSupportEmail({})).toBe(DEFAULT_SUPPORT_EMAIL);
  expect(getSupportEmail({ SUPPORT_EMAIL: "   " })).toBe(DEFAULT_SUPPORT_EMAIL);
});

test("getCanonicalSiteUrl normalizes trailing slashes and validates scheme", () => {
  expect(
    getCanonicalSiteUrl({ NEXT_PUBLIC_SITE_URL: "https://example.com/" }),
  ).toBe("https://example.com");
  expect(getCanonicalSiteUrl({ SITE_URL: "invalid-url" })).toBe(
    "https://submeter.dpdns.org",
  );
});
