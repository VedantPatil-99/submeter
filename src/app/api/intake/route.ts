import { generateIntake } from "../../../lib/server/gemini-intake";
import { createIntakeHandler } from "../../../lib/server/intake-handler";
import {
  admitRate,
  reserveIntake,
  settleIntake,
} from "../../../lib/server/supabase-store";

export const runtime = "nodejs";
export const maxDuration = 30;

export const POST = createIntakeHandler({
  env: process.env,
  admit: admitRate,
  reserve: reserveIntake,
  settle: settleIntake,
  generate: generateIntake,
});
