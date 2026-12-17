import type { ServerEnv } from "./backend-http";

export const GEMINI_MODEL = "gemini-3.5-flash-lite";
export const GEMINI_OUTPUT_LIMIT = 1_500;
export const GEMINI_INPUT_LIMIT = 1_048_576;
export const GEMINI_TIMEOUT_MS = 8_000;

export type GeminiTier = "free" | "paid";

// Google AI Studio's supported ISO country and territory codes, checked 2026-12-17.
// https://aistudio.google.com/docs/available-regions
const supportedRegions = new Set(
  `
  AL DZ AS AD AO AI AQ AG AR AM AW AU AT AZ BS BH BD BB BE BZ BJ BM BT BO BA BW BR IO VG BN BG BF BI
  CV KH CM CA BQ KY CF TD CL CX CC CO KM CK CR CI HR CW CZ CD DK DJ DM DO EC EG SV GQ ER EE SZ ET FK
  FO FJ FI FR GF GA GM GE DE GH GI GR GL GD GU GT GG GN GW GY HT HM HN HU IS IN ID IQ IE IM IL IT JM
  JP JE JO KZ KE KI XK KW KG LA LV LB LS LR LY LI LT LU MG MW MY MV ML MT MH MR MU MX FM MD MC MN ME
  MS MA MZ NA NR NP NL NC NZ NI NE NG NU NF MK MP NO OM PK PW PS PA PG PY PE PH PN PL PT PR QA CY CG
  RO RW RE BL SH KN LC PM VC WS SM ST SA SN RS SC SL SG SK SI SB SO ZA GS KR SS ES LK SD SR SE CH SY
  TW TJ TZ TH TL TG TK TO TT TN TM TC TV TR UG UA AE GB US UM UY VI UZ VU VA VE VN WF EH YE ZM ZW AX
`
    .trim()
    .split(/\s+/),
);

// EEA, the UK and Switzerland require Paid Services under Google's Gemini terms.
const paidOnlyRegions = new Set(
  `
  AT BE BG HR CY CZ DK EE FI FR DE GR HU IS IE IT LV LI LT LU MT NL NO PL PT RO SK SI ES SE
  GB CH AX GF RE
`
    .trim()
    .split(/\s+/),
);

export function intakeRegionAllowed(
  env: ServerEnv,
  country: string | null,
  tier: GeminiTier,
) {
  if (env.NODE_ENV === "development") return true;
  return (
    country !== null &&
    supportedRegions.has(country) &&
    (tier === "paid" || !paidOnlyRegions.has(country))
  );
}

const disclosures = {
  free: "Google may use this text and Gemini's response to improve its products, and human reviewers may process them.",
  paid: "Google excludes this text and Gemini's response from product improvement under Paid Services. It may retain data for a limited time for abuse prevention and legal purposes.",
} as const;

export function getIntakeConfig(
  env: ServerEnv,
): { tier: GeminiTier; apiKey: string } | null {
  if (env.GEMINI_ENABLED === "false") return null;
  const tier = env.GEMINI_TIER;
  if (tier !== "free" && tier !== "paid") return null;
  const apiKey = (
    tier === "free" ? env.GEMINI_API_KEY_FREE : env.GEMINI_API_KEY_PAID
  )?.trim();
  return apiKey ? { tier, apiKey } : null;
}

/** Call on the server before rendering the intake form. */
export function getIntakeDisclosure(env: ServerEnv, country: string | null) {
  const config = getIntakeConfig(env);
  if (!config || !intakeRegionAllowed(env, country, config.tier)) return null;
  return {
    tier: config.tier,
    text: `${disclosures[config.tier]} Omit secrets, personal data, and sensitive customer information.`,
  };
}
