import { exec } from "node:child_process"
import { promisify } from "node:util"
import { detectDanger, truncateOutput } from "../safety.ts"
import type { Tool } from "../types.ts"

const execAsync = promisify(exec)
const DEFAULT_TIMEOUT_MS = 20_000
const MAX_BUFFER_BYTES = 1024 * 1024

export const bashTool: Tool = {
  schema: {
    type: "function",
    function: {
      name: "bash",
      description:
        "Run a shell command inside the workspace directory (e.g. ls, git status, tests). Dangerous commands require user confirmation.",
      parameters: {
        type: "object",
        properties: {
          command: { type: "string", description: "Shell command to execute" },
        },
        required: ["command"],
      },
    },
  },
  async execute(args, ctx) {
    const command = String(args.command ?? "").trim()
    if (!command) throw new Error("command must not be empty.")

    const level = detectDanger(command)
    if (level === "block") {
      throw new Error(`Blocked dangerous command: ${command}`)
    }
    if (level === "confirm") {
      const ok = await ctx.confirm(`Run potentially dangerous command?\n  $ ${command}`)
      if (!ok) return `Cancelled by user: refused to run "${command}".`
    }

    try {
      const { stdout, stderr } = await execAsync(command, {
        cwd: ctx.cwd,
        timeout: DEFAULT_TIMEOUT_MS,
        maxBuffer: MAX_BUFFER_BYTES,
      })
      const output = [stdout, stderr].filter(Boolean).join("\n").trim()
      return truncateOutput(output || "(command succeeded with no output)")
    } catch (err) {
      const e = err as { code?: number; stdout?: string; stderr?: string; message?: string }
      const output = [e.stdout, e.stderr, e.message].filter(Boolean).join("\n").trim()
      return truncateOutput(`Exit code ${e.code ?? 1}:\n${output}`)
    }
  },
}
