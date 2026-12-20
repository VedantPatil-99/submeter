export const BRAND_NAME = "Submeter";
export const PARENT_BRAND_NAME = "Meterline";
export const BRAND_LOCKUP = `${BRAND_NAME} by ${PARENT_BRAND_NAME}`;

export const DEFAULT_SUPPORT_EMAIL = "support@submeter.dpdns.org";
export const TRANSACTIONAL_SENDER_EMAIL = "notifications@submeter.dpdns.org";
export const DEFAULT_SITE_URL = "https://submeter.dpdns.org";
export const GITHUB_REPO_URL = "https://github.com/VedantPatil-99/submeter";

/**
 * Returns the monitored support email address configured for inquiries and
 * data/lead withdrawal requests, falling back to the public default.
 */
export function getSupportEmail(
  env: Record<string, string | undefined> = process.env,
): string {
  const configured = env.SUPPORT_EMAIL?.trim();
  return configured && configured.length > 0
    ? configured
    : DEFAULT_SUPPORT_EMAIL;
}

/**
 * Resolves the canonical public origin for metadata and canonical links.
 */
export function getCanonicalSiteUrl(
  env: Record<string, string | undefined> = process.env,
): string {
  const candidate =
    env.NEXT_PUBLIC_SITE_URL?.trim() ?? env.SITE_URL?.trim() ?? "";
  if (candidate.startsWith("https://") || candidate.startsWith("http://")) {
    return candidate.replace(/\/+$/, "");
  }
  return DEFAULT_SITE_URL;
}
