import type { LLMConfig, LLMResponse, Message, ToolCall, ToolSchema } from "./types.ts"

interface OpenAIResponse {
  choices?: Array<{
    message?: {
      content?: string | null
      tool_calls?: ToolCall[]
    }
    finish_reason?: string
  }>
  usage?: {
    prompt_tokens?: number
    completion_tokens?: number
    total_tokens?: number
  }
}

/**
 * Single-protocol client for any OpenAI-compatible /chat/completions endpoint.
 * Zero SDK abstractions so every field on the wire stays transparent.
 */
export async function chat(params: {
  config: LLMConfig
  messages: Message[]
  tools?: ToolSchema[]
  temperature?: number
  signal?: AbortSignal
}): Promise<LLMResponse> {
  const { config, messages, tools, temperature = 0.2, signal } = params

  const body: Record<string, unknown> = {
    model: config.model,
    messages,
    temperature,
  }
  if (tools && tools.length > 0) {
    body.tools = tools
  }

  const res = await fetch(`${config.baseUrl}/chat/completions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${config.apiKey}`,
    },
    body: JSON.stringify(body),
    signal,
  })

  if (!res.ok) {
    const detail = await res.text().catch(() => "")
    throw new Error(`LLM API error (${res.status}): ${detail || res.statusText}`)
  }

  const data = (await res.json()) as OpenAIResponse
  const choice = data.choices?.[0]
  if (!choice?.message) {
    throw new Error("LLM API returned an empty response (no choices[0].message).")
  }

  return {
    content: choice.message.content ?? null,
    toolCalls: choice.message.tool_calls ?? [],
    finishReason: choice.finish_reason ?? "stop",
    usage: {
      promptTokens: data.usage?.prompt_tokens ?? 0,
      completionTokens: data.usage?.completion_tokens ?? 0,
      totalTokens: data.usage?.total_tokens ?? 0,
    },
  }
}
