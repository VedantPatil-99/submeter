import "server-only";
import { GoogleGenAI } from "@google/genai";
import { INTAKE_PROVIDER_SCHEMA } from "../intake-schema";
import { GEMINI_MODEL, GEMINI_OUTPUT_LIMIT } from "./intake-config";
import type { GeminiResult } from "./intake-handler";
import { INTAKE_SYSTEM_PROMPT } from "./intake-prompt";

export async function generateIntake(
  apiKey: string,
  description: string,
  signal: AbortSignal,
): Promise<GeminiResult> {
  const client = new GoogleGenAI({ apiKey, vertexai: false, apiVersion: "v1" });
  try {
    const result = await client.interactions.create(
      {
        model: GEMINI_MODEL,
        input: description,
        system_instruction: INTAKE_SYSTEM_PROMPT,
        store: false,
        background: false,
        stream: false,
        automatic_continuation: false,
        service_tier: "standard",
        generation_config: {
          thinking_level: "minimal",
          max_output_tokens: GEMINI_OUTPUT_LIMIT,
        },
        response_format: {
          type: "text",
          mime_type: "application/json",
          schema: INTAKE_PROVIDER_SCHEMA,
        },
      },
      { signal, retries: { strategy: "none" } },
    );
    if (
      result.status === "completed" ||
      result.status === "failed" ||
      result.status === "incomplete" ||
      result.status === "cancelled"
    ) {
      return {
        kind: "terminal",
        text:
          result.status === "completed" ? (result.output_text ?? null) : null,
        usage: result.usage,
      };
    }
    return { kind: "uncertain" };
  } catch (error) {
    if (signal.aborted) return { kind: "timeout" };
    const status =
      error instanceof Error &&
      "status" in error &&
      typeof error.status === "number"
        ? error.status
        : undefined;
    if (status === 429) return { kind: "quota" };
    console.warn(`Gemini intake upstream HTTP status: ${status ?? "unknown"}`);
    return { kind: "uncertain" };
  }
}
