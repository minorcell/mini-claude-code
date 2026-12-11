import { readdir, readFile, stat } from "node:fs/promises"
import { join, relative } from "node:path"
import { resolveSafePath, truncateOutput } from "../safety.ts"
import type { Tool } from "../types.ts"

const IGNORED_DIRS = new Set([".git", "node_modules", "dist", "build", ".next", "coverage"])
const MAX_FILE_BYTES = 512 * 1024
const MAX_MATCHES = 80

export const grepTool: Tool = {
  schema: {
    type: "function",
    function: {
      name: "grep",
      description:
        "Search for a plain string or regular expression across files in the workspace. Returns file:line: content.",
      parameters: {
        type: "object",
        properties: {
          pattern: { type: "string", description: "Search string or JavaScript RegExp pattern" },
          path: { type: "string", description: "Directory or file to search (default: '.')" },
        },
        required: ["pattern"],
      },
    },
  },
  async execute(args, ctx) {
    const pattern = String(args.pattern ?? "")
    if (!pattern) throw new Error("pattern must not be empty.")

    const startPath = resolveSafePath(String(args.path ?? "."), ctx.cwd)
    const regex = new RegExp(pattern, "i")
    const matches: string[] = []

    async function walk(target: string): Promise<void> {
      if (matches.length >= MAX_MATCHES) return
      const info = await stat(target)

      if (info.isDirectory()) {
        const entries = await readdir(target, { withFileTypes: true })
        for (const entry of entries) {
          if (matches.length >= MAX_MATCHES) break
          if (entry.isDirectory() && IGNORED_DIRS.has(entry.name)) continue
          await walk(join(target, entry.name))
        }
        return
      }

      if (!info.isFile() || info.size > MAX_FILE_BYTES) return
      const content = await readFile(target, "utf8").catch(() => "")
      if (content.includes("\u0000")) return // skip binary files

      const rel = relative(ctx.cwd, target) || target
      const lines = content.split(/\r?\n/)
      for (let i = 0; i < lines.length; i++) {
        if (regex.test(lines[i])) {
          matches.push(`${rel}:${i + 1}: ${lines[i].trim()}`)
          if (matches.length >= MAX_MATCHES) break
        }
      }
    }

    await walk(startPath)
    if (matches.length === 0) return `No matches found for "${pattern}".`
    const suffix = matches.length >= MAX_MATCHES ? `\n... [reached ${MAX_MATCHES} matches limit]` : ""
    return truncateOutput(matches.join("\n") + suffix)
  },
}
