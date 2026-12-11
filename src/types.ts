export interface ToolCall {
  id: string
  type: "function"
  function: {
    name: string
    arguments: string
  }
}

export type Message =
  | { role: "system"; content: string }
  | { role: "user"; content: string }
  | { role: "assistant"; content: string | null; tool_calls?: ToolCall[] }
  | { role: "tool"; tool_call_id: string; name: string; content: string }

export interface ToolSchema {
  type: "function"
  function: {
    name: string
    description: string
    parameters: {
      type: "object"
      properties: Record<string, { type: string; description: string }>
      required?: string[]
    }
  }
}

export interface ToolContext {
  cwd: string
  confirm: (prompt: string) => Promise<boolean>
}

export interface Tool {
  schema: ToolSchema
  execute: (args: Record<string, unknown>, ctx: ToolContext) => Promise<string>
}

export interface LLMConfig {
  apiKey: string
  baseUrl: string
  model: string
}

export interface Usage {
  promptTokens: number
  completionTokens: number
  totalTokens: number
}

export interface LLMResponse {
  content: string | null
  toolCalls: ToolCall[]
  finishReason: string
  usage: Usage
}
