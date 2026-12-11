import { mkdir, writeFile } from "node:fs/promises"
import { dirname } from "node:path"
import { isSensitivePath, resolveSafePath } from "../safety.ts"
import type { Tool } from "../types.ts"

export const writeTool: Tool = {
  schema: {
    type: "function",
    function: {
      name: "write_file",
      description:
        "Create a new file or overwrite an existing file. Prefer edit_file for small changes.",
      parameters: {
        type: "object",
        properties: {
          path: { type: "string", description: "Relative file path in the workspace" },
          content: { type: "string", description: "Full content to write" },
        },
        required: ["path", "content"],
      },
    },
  },
  async execute(args, ctx) {
    const inputPath = String(args.path ?? "")
    const content = String(args.content ?? "")
    const filePath = resolveSafePath(inputPath, ctx.cwd)

    if (isSensitivePath(inputPath)) {
      const ok = await ctx.confirm(`Write to sensitive file "${inputPath}"?`)
      if (!ok) return `Cancelled by user: refused to write "${inputPath}".`
    }

    await mkdir(dirname(filePath), { recursive: true })
    await writeFile(filePath, content, "utf8")
    return `Wrote ${content.length} chars to ${inputPath}`
  },
}
