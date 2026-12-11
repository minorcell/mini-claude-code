import { readFile } from "node:fs/promises"
import { resolveSafePath, truncateOutput } from "../safety.ts"
import type { Tool } from "../types.ts"

export const readTool: Tool = {
  schema: {
    type: "function",
    function: {
      name: "read_file",
      description:
        "Read a file inside the workspace with line numbers. Use offset and limit for large files.",
      parameters: {
        type: "object",
        properties: {
          path: { type: "string", description: "Relative file path in the workspace" },
          offset: { type: "number", description: "1-based start line (default: 1)" },
          limit: { type: "number", description: "Max number of lines to return (default: 200)" },
        },
        required: ["path"],
      },
    },
  },
  async execute(args, ctx) {
    const filePath = resolveSafePath(String(args.path ?? ""), ctx.cwd)
    const raw = await readFile(filePath, "utf8")
    const lines = raw.split(/\r?\n/)

    const offset = Math.max(1, Number(args.offset ?? 1) || 1)
    const limit = Math.max(1, Math.min(500, Number(args.limit ?? 200) || 200))
    const slice = lines.slice(offset - 1, offset - 1 + limit)

    const formatted = slice
      .map((line, i) => `${String(offset + i).padStart(4, " ")} | ${line}`)
      .join("\n")

    const header = `File: ${args.path} (lines ${offset}-${offset + slice.length - 1} of ${lines.length})`
    return truncateOutput(`${header}\n${formatted}`)
  },
}
