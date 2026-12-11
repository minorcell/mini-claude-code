import { readFileSync } from "node:fs"
import { resolve } from "node:path"
import type { LLMConfig } from "./types.ts"

/**
 * Minimal zero-dependency .env loader.
 * Existing process.env values always take precedence.
 */
export function loadDotEnv(cwd = process.cwd()): void {
  try {
    const raw = readFileSync(resolve(cwd, ".env"), "utf8")
    for (const line of raw.split(/\r?\n/)) {
      const trimmed = line.trim()
      if (!trimmed || trimmed.startsWith("#")) continue

      const eq = trimmed.indexOf("=")
      if (eq === -1) continue

      const key = trimmed.slice(0, eq).trim()
      let value = trimmed.slice(eq + 1).trim()
      if (
        (value.startsWith('"') && value.endsWith('"')) ||
        (value.startsWith("'") && value.endsWith("'"))
      ) {
        value = value.slice(1, -1)
      }

      if (key && process.env[key] === undefined) {
        process.env[key] = value
      }
    }
  } catch {
    // .env is optional
  }
}

export function loadConfig(): LLMConfig {
  loadDotEnv()

  const apiKey = process.env.API_KEY || process.env.OPENAI_API_KEY || ""
  const baseUrl = (
    process.env.BASE_URL ||
    process.env.OPENAI_BASE_URL ||
    "https://api.openai.com/v1"
  ).replace(/\/+$/, "")
  const model = process.env.MODEL || "gpt-4.1-mini"

  if (!apiKey) {
    throw new Error(
      "Missing API_KEY (or OPENAI_API_KEY). Copy .env.example to .env or export API_KEY.",
    )
  }

  return { apiKey, baseUrl, model }
}
