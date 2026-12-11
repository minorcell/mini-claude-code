import { stdin as input, stdout as output } from "node:process"
import { createInterface } from "node:readline/promises"
import { compressHistory, shouldCompress } from "./context.ts"
import { loadConfig } from "./env.ts"
import { runAgentLoop } from "./loop.ts"
import { TOOLS } from "./tools/index.ts"
import type { Message } from "./types.ts"

const C = {
  reset: "\x1b[0m",
  bold: "\x1b[1m",
  dim: "\x1b[90m",
  cyan: "\x1b[36m",
  green: "\x1b[32m",
  yellow: "\x1b[33m",
  red: "\x1b[31m",
  blue: "\x1b[34m",
}

function previewArgs(raw: string, max = 100): string {
  const compact = raw.replace(/\s+/g, " ").trim()
  return compact.length > max ? `${compact.slice(0, max)}...` : compact
}

function printHelp(): void {
  console.log(`
${C.bold}Commands:${C.reset}
  /reset   Clear conversation history
  /help    Show this help message
  /exit    Quit

${C.bold}Tools:${C.reset}
  ${Object.keys(TOOLS).join(", ")}
`)
}

async function main(): Promise<void> {
  const config = loadConfig()
  const cwd = process.cwd()
  const rl = createInterface({ input, output })

  let history: Message[] = []
  let summary: string | undefined

  const confirm = async (promptText: string): Promise<boolean> => {
    const answer = await rl.question(`${C.yellow}[confirm] ${promptText} (y/N) ${C.reset}`)
    return /^y(es)?$/i.test(answer.trim())
  }

  console.log(
    `${C.bold}mini-claude-code${C.reset} ${C.dim}(${config.model} · ${cwd})${C.reset}`,
  )
  console.log(`${C.dim}Type a coding task, or /help for commands.${C.reset}`)

  try {
    while (true) {
      let line: string
      try {
        line = await rl.question(`\n${C.blue}> ${C.reset}`)
      } catch {
        break // EOF / Ctrl+D
      }

      const text = line.trim()
      if (!text) continue

      if (text === "/exit" || text === "/quit") break
      if (text === "/help") {
        printHelp()
        continue
      }
      if (text === "/reset") {
        history = []
        summary = undefined
        console.log(`${C.dim}[session cleared]${C.reset}`)
        continue
      }

      try {
        const result = await runAgentLoop({
          config,
          history,
          userInput: text,
          summary,
          ctx: { cwd, confirm },
          onStep: ({ step, text: thought, toolCalls }) => {
            console.log(`\n${C.cyan}── step ${step} ──${C.reset}`)
            if (thought?.trim()) console.log(thought.trim())
            for (const call of toolCalls) {
              console.log(
                `${C.green}● ${call.function.name}${C.reset} ${C.dim}${previewArgs(call.function.arguments)}${C.reset}`,
              )
            }
          },
        })

        history.push(...result.newMessages)

        if (result.steps > 1) {
          console.log(`\n${C.dim}[done in ${result.steps} steps · ${result.usage.totalTokens} tokens]${C.reset}`)
        }
        if (result.reply) {
          console.log(`\n${result.reply}`)
        }

        if (shouldCompress(result.lastPromptTokens)) {
          console.log(`\n${C.yellow}[context near limit, compressing history...]${C.reset}`)
          summary = await compressHistory(config, history)
          history = []
          console.log(`${C.dim}[context compressed]${C.reset}`)
        }
      } catch (err) {
        console.error(`\n${C.red}[error] ${(err as Error).message}${C.reset}`)
      }
    }
  } finally {
    rl.close()
  }
}

main().catch((err) => {
  console.error(`${C.red}[error] ${(err as Error).message}${C.reset}`)
  process.exit(1)
})
