import type { Tool, ToolContext, ToolSchema } from "../types.ts"
import { bashTool } from "./bash.ts"
import { editTool } from "./edit.ts"
import { grepTool } from "./grep.ts"
import { readTool } from "./read.ts"
import { writeTool } from "./write.ts"

export const TOOLS: Record<string, Tool> = {
  read_file: readTool,
  write_file: writeTool,
  edit_file: editTool,
  grep: grepTool,
  bash: bashTool,
}

export const TOOL_SCHEMAS: ToolSchema[] = Object.values(TOOLS).map((t) => t.schema)

export async function executeTool(
  name: string,
  rawArgs: string,
  ctx: ToolContext,
): Promise<string> {
  const tool = TOOLS[name]
  if (!tool) {
    return `Error: unknown tool "${name}". Available tools: ${Object.keys(TOOLS).join(", ")}.`
  }

  let parsedArgs: Record<string, unknown>
  try {
    parsedArgs = rawArgs ? (JSON.parse(rawArgs) as Record<string, unknown>) : {}
  } catch (err) {
    return `Error: invalid JSON arguments for "${name}": ${(err as Error).message}`
  }

  try {
    return await tool.execute(parsedArgs, ctx)
  } catch (err) {
    return `Error: ${(err as Error).message}`
  }
}
