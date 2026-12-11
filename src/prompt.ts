import { platform } from "node:os"

const BASE_SYSTEM_PROMPT = `You are mini-claude-code, a coding agent running in the user's terminal.

Rules:
1. Read before edit: inspect files with read_file or grep before modifying them.
2. Prefer edit_file over write_file for targeted changes to existing files.
3. Keep changes minimal and directly tied to the user's request.
4. Verify your edits when possible (e.g. run tests or typecheck via bash).
5. If requirements are ambiguous, ask a concise clarifying question instead of guessing.
6. Reply in the same language the user uses.`

export function buildSystemPrompt(cwd: string, summary?: string): string {
  const parts = [
    BASE_SYSTEM_PROMPT,
    `\nEnvironment:\n- Workspace: ${cwd}\n- OS: ${platform()}\n- Date: ${new Date().toISOString().slice(0, 10)}`,
  ]

  if (summary) {
    parts.push(`\nConversation summary so far:\n${summary}`)
  }

  return parts.join("\n")
}
