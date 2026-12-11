/**
 * Step 0: The entire Coding Agent concept in ~90 lines of zero-dependency TypeScript.
 *
 * Run:
 *   API_KEY=sk-... node examples/minimal-loop.ts "list files and summarize package.json"
 */
import { execSync } from "node:child_process"
import { readFileSync } from "node:fs"

const API_KEY = process.env.API_KEY || process.env.OPENAI_API_KEY
const BASE_URL = (process.env.BASE_URL || "https://api.openai.com/v1").replace(/\/+$/, "")
const MODEL = process.env.MODEL || "gpt-4.1-mini"

if (!API_KEY) {
  console.error("Set API_KEY (or OPENAI_API_KEY) before running.")
  process.exit(1)
}

const tools = [
  {
    type: "function",
    function: {
      name: "read_file",
      description: "Read a UTF-8 file from the current directory",
      parameters: {
        type: "object",
        properties: { path: { type: "string" } },
        required: ["path"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "bash",
      description: "Run a read-only shell command (e.g. ls, git status)",
      parameters: {
        type: "object",
        properties: { command: { type: "string" } },
        required: ["command"],
      },
    },
  },
]

function runTool(name: string, argsJson: string): string {
  try {
    const args = JSON.parse(argsJson) as Record<string, string>
    if (name === "read_file") return readFileSync(args.path, "utf8").slice(0, 8000)
    if (name === "bash") return execSync(args.command, { encoding: "utf8", timeout: 10_000 }).slice(0, 8000)
    return `Unknown tool: ${name}`
  } catch (err) {
    return `Error: ${(err as Error).message}`
  }
}

async function main() {
  const task = process.argv.slice(2).join(" ") || "Inspect package.json and explain this project."
  const messages: Array<Record<string, unknown>> = [
    { role: "system", content: "You are a minimal coding agent. Use tools to inspect files before answering." },
    { role: "user", content: task },
  ]

  for (let step = 1; step <= 10; step++) {
    const res = await fetch(`${BASE_URL}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${API_KEY}`,
      },
      body: JSON.stringify({ model: MODEL, messages, tools, temperature: 0.2 }),
    })

    if (!res.ok) throw new Error(`API ${res.status}: ${await res.text()}`)
    const data = (await res.json()) as {
      choices: Array<{
        message: {
          content: string | null
          tool_calls?: Array<{ id: string; function: { name: string; arguments: string } }>
        }
      }>
    }

    const msg = data.choices[0].message
    messages.push({ role: "assistant", content: msg.content, ...(msg.tool_calls ? { tool_calls: msg.tool_calls } : {}) })

    if (!msg.tool_calls?.length) {
      console.log(msg.content)
      return
    }

    for (const call of msg.tool_calls) {
      console.log(`[step ${step}] ${call.function.name}(${call.function.arguments})`)
      const output = runTool(call.function.name, call.function.arguments)
      messages.push({ role: "tool", tool_call_id: call.id, name: call.function.name, content: output })
    }
  }
}

await main()
