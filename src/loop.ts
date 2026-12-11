import { chat } from "./llm.ts"
import { buildSystemPrompt } from "./prompt.ts"
import { executeTool, TOOL_SCHEMAS } from "./tools/index.ts"
import type { LLMConfig, LLMResponse, Message, ToolCall, ToolContext, Usage } from "./types.ts"

export interface StepEvent {
  step: number
  text: string | null
  toolCalls: ToolCall[]
}

export interface AgentLoopOptions {
  config: LLMConfig
  history: Message[]
  userInput: string
  ctx: ToolContext
  summary?: string
  maxSteps?: number
  onStep?: (event: StepEvent) => void
  onToolResult?: (name: string, result: string) => void
  callLLM?: typeof chat
}

export interface AgentLoopResult {
  reply: string
  newMessages: Message[]
  steps: number
  lastPromptTokens: number
  usage: Usage
}

/**
 * The entire coding agent in one explicit loop:
 *   1. Send [system, ...history, user] + tool schemas to the LLM.
 *   2. If the LLM returns tool_calls, execute each tool and append role:"tool" messages.
 *   3. Repeat until the LLM responds with plain text (no tool_calls) or maxSteps is reached.
 */
export async function runAgentLoop(options: AgentLoopOptions): Promise<AgentLoopResult> {
  const {
    config,
    history,
    userInput,
    ctx,
    summary,
    maxSteps = 25,
    onStep,
    onToolResult,
    callLLM = chat,
  } = options

  const systemMessage: Message = {
    role: "system",
    content: buildSystemPrompt(ctx.cwd, summary),
  }

  const newMessages: Message[] = [{ role: "user", content: userInput }]
  const totalUsage: Usage = { promptTokens: 0, completionTokens: 0, totalTokens: 0 }
  let lastPromptTokens = 0

  for (let step = 1; step <= maxSteps; step++) {
    const response: LLMResponse = await callLLM({
      config,
      messages: [systemMessage, ...history, ...newMessages],
      tools: TOOL_SCHEMAS,
    })

    lastPromptTokens = response.usage.promptTokens
    totalUsage.promptTokens += response.usage.promptTokens
    totalUsage.completionTokens += response.usage.completionTokens
    totalUsage.totalTokens += response.usage.totalTokens

    const assistantMsg: Message = {
      role: "assistant",
      content: response.content,
      ...(response.toolCalls.length > 0 ? { tool_calls: response.toolCalls } : {}),
    }
    newMessages.push(assistantMsg)

    // No tool calls -> the model is done for this turn.
    if (response.toolCalls.length === 0) {
      return {
        reply: (response.content ?? "").trim(),
        newMessages,
        steps: step,
        lastPromptTokens,
        usage: totalUsage,
      }
    }

    onStep?.({ step, text: response.content, toolCalls: response.toolCalls })

    for (const call of response.toolCalls) {
      const output = await executeTool(call.function.name, call.function.arguments, ctx)
      onToolResult?.(call.function.name, output)
      newMessages.push({
        role: "tool",
        tool_call_id: call.id,
        name: call.function.name,
        content: output,
      })
    }
  }

  return {
    reply: `Reached max steps (${maxSteps}) without a final response.`,
    newMessages,
    steps: maxSteps,
    lastPromptTokens,
    usage: totalUsage,
  }
}
