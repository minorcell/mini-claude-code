import assert from "node:assert/strict"
import { mkdtemp, rm, writeFile } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { after, before, describe, it } from "node:test"
import { runAgentLoop } from "../src/loop.ts"
import type { LLMConfig, LLMResponse, Message } from "../src/types.ts"

const FAKE_CONFIG: LLMConfig = {
  apiKey: "test-key",
  baseUrl: "https://example.invalid/v1",
  model: "test-model",
}

describe("runAgentLoop", () => {
  let cwd = ""

  before(async () => {
    cwd = await mkdtemp(join(tmpdir(), "mini-claude-code-loop-"))
    await writeFile(join(cwd, "note.txt"), "secret-value-42\n", "utf8")
  })

  after(async () => {
    await rm(cwd, { recursive: true, force: true })
  })

  it("executes tool calls and feeds role:tool back into the next LLM step", async () => {
    const seenMessages: Message[][] = []
    let turn = 0

    const mockLLM = async ({ messages }: { messages: Message[] }): Promise<LLMResponse> => {
      seenMessages.push(structuredClone(messages))
      turn++

      if (turn === 1) {
        return {
          content: "Let me read note.txt first.",
          toolCalls: [
            {
              id: "call_1",
              type: "function",
              function: {
                name: "read_file",
                arguments: JSON.stringify({ path: "note.txt" }),
              },
            },
          ],
          finishReason: "tool_calls",
          usage: { promptTokens: 100, completionTokens: 20, totalTokens: 120 },
        }
      }

      return {
        content: "The value in note.txt is secret-value-42.",
        toolCalls: [],
        finishReason: "stop",
        usage: { promptTokens: 150, completionTokens: 15, totalTokens: 165 },
      }
    }

    const result = await runAgentLoop({
      config: FAKE_CONFIG,
      history: [],
      userInput: "What is in note.txt?",
      ctx: { cwd, confirm: async () => false },
      callLLM: mockLLM,
    })

    assert.equal(result.steps, 2)
    assert.equal(result.reply, "The value in note.txt is secret-value-42.")
    assert.equal(result.usage.totalTokens, 285)
    assert.equal(result.lastPromptTokens, 150)

    const secondCallMessages = seenMessages[1]
    const toolMsg = secondCallMessages.find((m) => m.role === "tool")
    assert.ok(toolMsg && toolMsg.role === "tool")
    assert.equal(toolMsg.tool_call_id, "call_1")
    assert.match(toolMsg.content, /secret-value-42/)
  })

  it("stops safely when maxSteps is reached", async () => {
    const infiniteToolLLM = async (): Promise<LLMResponse> => ({
      content: null,
      toolCalls: [
        {
          id: "call_loop",
          type: "function",
          function: { name: "unknown_tool", arguments: "{}" },
        },
      ],
      finishReason: "tool_calls",
      usage: { promptTokens: 10, completionTokens: 10, totalTokens: 20 },
    })

    const result = await runAgentLoop({
      config: FAKE_CONFIG,
      history: [],
      userInput: "loop forever",
      ctx: { cwd, confirm: async () => false },
      maxSteps: 3,
      callLLM: infiniteToolLLM,
    })

    assert.equal(result.steps, 3)
    assert.match(result.reply, /Reached max steps \(3\)/)
  })
})
