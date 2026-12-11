import { chat } from "./llm.ts"
import type { LLMConfig, Message } from "./types.ts"

const DEFAULT_COMPRESS_THRESHOLD = 60_000

export function shouldCompress(
  promptTokens: number,
  threshold = DEFAULT_COMPRESS_THRESHOLD,
): boolean {
  return promptTokens >= threshold
}

/**
 * Compress a long conversation history into a concise summary so the agent
 * can continue without exceeding the context window.
 */
export async function compressHistory(
  config: LLMConfig,
  history: Message[],
): Promise<string> {
  const transcript = history
    .map((m) => {
      if (m.role === "tool") return `[tool:${m.name}] ${m.content.slice(0, 400)}`
      if (m.role === "assistant" && m.tool_calls?.length) {
        const calls = m.tool_calls.map((c) => `${c.function.name}(${c.function.arguments})`).join(", ")
        return `[assistant] ${m.content ?? ""} -> calls: ${calls}`
      }
      return `[${m.role}] ${m.content ?? ""}`
    })
    .join("\n")

  const res = await chat({
    config,
    temperature: 0,
    messages: [
      {
        role: "system",
        content:
          "Summarize the coding session below into concise bullet points: user goals, key files inspected or edited, commands run, and any pending work.",
      },
      { role: "user", content: transcript },
    ],
  })

  return (res.content ?? "").trim()
}
