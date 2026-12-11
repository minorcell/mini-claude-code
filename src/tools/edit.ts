import { readFile, writeFile } from "node:fs/promises"
import { isSensitivePath, resolveSafePath } from "../safety.ts"
import type { Tool } from "../types.ts"

export const editTool: Tool = {
  schema: {
    type: "function",
    function: {
      name: "edit_file",
      description:
        "Replace an exact, unique snippet in an existing file. Read the file first to ensure old_string matches uniquely.",
      parameters: {
        type: "object",
        properties: {
          path: { type: "string", description: "Relative file path in the workspace" },
          old_string: { type: "string", description: "Exact text to replace (must appear once)" },
          new_string: { type: "string", description: "Replacement text" },
        },
        required: ["path", "old_string", "new_string"],
      },
    },
  },
  async execute(args, ctx) {
    const inputPath = String(args.path ?? "")
    const oldStr = String(args.old_string ?? "")
    const newStr = String(args.new_string ?? "")

    if (!oldStr) {
      throw new Error("old_string must not be empty.")
    }

    const filePath = resolveSafePath(inputPath, ctx.cwd)

    if (isSensitivePath(inputPath)) {
      const ok = await ctx.confirm(`Edit sensitive file "${inputPath}"?`)
      if (!ok) return `Cancelled by user: refused to edit "${inputPath}".`
    }

    const content = await readFile(filePath, "utf8")
    const firstIndex = content.indexOf(oldStr)
    if (firstIndex === -1) {
      throw new Error(`old_string not found in ${inputPath}.`)
    }
    if (content.indexOf(oldStr, firstIndex + 1) !== -1) {
      throw new Error(
        `old_string matched multiple times in ${inputPath}. Provide more surrounding context.`,
      )
    }

    const updated =
      content.slice(0, firstIndex) + newStr + content.slice(firstIndex + oldStr.length)
    await writeFile(filePath, updated, "utf8")
    return `Edited ${inputPath} successfully.`
  },
}
