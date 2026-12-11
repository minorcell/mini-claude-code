# mini-claude-code

[简体中文](./README.md) | English

**A zero-dependency Coding Agent built from scratch in TypeScript.**
Keep it simple. Keep it right. Keep it easy to learn.

No AI SDKs, no multi-provider abstractions, no TUI frameworks — just native `fetch`, Node.js built-ins, and ~800 lines of readable TypeScript so you can read the entire codebase in one sitting and see how tools, loops, safety, and context compression actually work.

## Why This Repo Exists

Most agent repositories hide the core loop inside heavy SDKs or bury it under thousands of lines of UI and provider boilerplate. `mini-claude-code` strips everything back to the essentials:

- **Zero runtime dependencies** (`"dependencies": {}`) — runs directly on **Node.js ≥ 22.6** or **Bun** without installing a single runtime package.
- **One explicit loop** — [`src/loop.ts`](./src/loop.ts) shows the full `user → assistant(tool_calls) → tool → assistant` cycle with zero magic.
- **Single standard protocol** — [`src/llm.ts`](./src/llm.ts) speaks plain OpenAI-compatible `/chat/completions`, working out of the box with OpenAI, DeepSeek, OpenRouter, Kimi, Ollama, and any compatible gateway via 3 env vars.
- **Real safety guards** — workspace path-escape blocking, unique-match file edits, output truncation, and interactive confirmation for risky shell commands.

## How It Works

![mini-claude-code architecture](./assets/architecture-en.svg)

## Quick Start (30 Seconds)

Requires **Node.js ≥ 22.6** (native TypeScript execution) or **Bun**.

```bash
git clone https://github.com/minorcell/mini-claude-code.git
cd mini-claude-code
cp .env.example .env
# Edit .env and set your API_KEY (plus optional BASE_URL & MODEL)

node src/index.ts
# or: bun src/index.ts
```

### Configuration (3 Env Vars)

| Variable | Default | Description |
| --- | --- | --- |
| `API_KEY` | *(required)* | API key (also falls back to `OPENAI_API_KEY`) |
| `BASE_URL` | `https://api.openai.com/v1` | Any OpenAI-compatible API base URL |
| `MODEL` | `gpt-4.1-mini` | Model name on that endpoint |

Examples:

```bash
# DeepSeek
API_KEY=sk-... BASE_URL=https://api.deepseek.com/v1 MODEL=deepseek-chat node src/index.ts

# Local Ollama
API_KEY=ollama BASE_URL=http://localhost:11434/v1 MODEL=qwen2.5-coder:14b node src/index.ts
```

## Start Here If You Are Learning

1. **5-minute single-file version**: Read [`examples/minimal-loop.ts`](./examples/minimal-loop.ts) (~100 lines, `read_file` + `bash` + one loop):
   ```bash
   API_KEY=sk-... node examples/minimal-loop.ts "Summarize package.json"
   ```
2. **Full modular version** (`src/`, ~800 lines):

| File | Responsibility |
| --- | --- |
| [`src/types.ts`](./src/types.ts) | Core message, tool, and LLM response types |
| [`src/env.ts`](./src/env.ts) | Minimal `.env` loader & config |
| [`src/llm.ts`](./src/llm.ts) | Raw `fetch` client for `/chat/completions` |
| [`src/loop.ts`](./src/loop.ts) | The explicit multi-step Agent Loop |
| [`src/prompt.ts`](./src/prompt.ts) | System prompt + workspace context |
| [`src/context.ts`](./src/context.ts) | Token threshold check & history compression |
| [`src/safety.ts`](./src/safety.ts) | Workspace boundary check, command risk levels, truncation |
| [`src/tools/`](./src/tools/index.ts) | 5 tools: `read_file`, `write_file`, `edit_file`, `grep`, `bash` |
| [`src/index.ts`](./src/index.ts) | Minimal terminal REPL (`/help`, `/reset`, `/exit`) |

## Run Tests

Uses Node's built-in test runner (`node:test`) — still zero dependencies:

```bash
node --test tests/*.test.ts
```

## Notes

- Interactive tutorial & design notes: [minorcell.dev/tutorials/build-mini-claude-code](https://minorcell.dev/tutorials/build-mini-claude-code) · [minorcell.dev/projects/mini-claude-code](https://minorcell.dev/projects/mini-claude-code)
- Previous Go + Bubble Tea implementation is archived on the `legacy-go` branch.

## Contributors

![](https://hub-io-mcells-projects.vercel.app/r/minorcell/mini-claude-code)
