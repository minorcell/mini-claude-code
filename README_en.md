# mini-claude-code

[简体中文](./README.md) | English

> A teaching repository for developers learning how Coding Agents work. Previously built with TypeScript + AI SDK and later experimented with Go + Bubble Tea (archived on the `legacy-go` branch), now rewritten in zero-dependency TypeScript — keeping it simple, right, and easy to learn.
>
> Interactive tutorial: [minorcell.dev/tutorials/build-mini-claude-code](https://minorcell.dev/tutorials/build-mini-claude-code)
>
> Project overview & notes: [minorcell.dev/projects/mini-claude-code](https://minorcell.dev/projects/mini-claude-code)

`mini-claude-code` is a minimal Coding Agent built with zero runtime dependencies. Using only native `fetch` and Node.js built-ins, it provides file reading, targeted editing, code search, shell execution, and context compression inside a terminal REPL.

## How It Works

![mini-claude-code architecture](./assets/architecture-en.svg)

## Quick Start

Requires **Node.js ≥ 22.6** (native TypeScript execution) or **Bun** — no `npm install` needed:

```bash
git clone https://github.com/minorcell/mini-claude-code.git
cd mini-claude-code
cp .env.example .env
# Set API_KEY (and optional BASE_URL / MODEL) in .env

node src/index.ts
# or: bun src/index.ts
```

### Environment Variables

Speaks the standard OpenAI-compatible `/chat/completions` API:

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

## Repository Structure

- `examples/minimal-loop.ts`: Single-file ~100-line starter (`read_file` + `bash` + one loop):
  ```bash
  API_KEY=sk-... node examples/minimal-loop.ts "Summarize package.json"
  ```
- `src/`: Full implementation (~800 lines):

| File | Description |
| --- | --- |
| [`src/types.ts`](./src/types.ts) | Core message, tool, and LLM response types |
| [`src/env.ts`](./src/env.ts) | Minimal `.env` loader & config |
| [`src/llm.ts`](./src/llm.ts) | Native `fetch` client for `/chat/completions` |
| [`src/loop.ts`](./src/loop.ts) | Multi-step Agent Loop |
| [`src/prompt.ts`](./src/prompt.ts) | System prompt & workspace context |
| [`src/context.ts`](./src/context.ts) | Token threshold check & history compression |
| [`src/safety.ts`](./src/safety.ts) | Workspace path guard, command risk levels, output truncation |
| [`src/tools/`](./src/tools/index.ts) | 5 built-in tools: `read_file`, `write_file`, `edit_file`, `grep`, `bash` |
| [`src/index.ts`](./src/index.ts) | Terminal REPL (`/help`, `/reset`, `/exit`) |

## Run Tests

Uses Node's built-in test runner (`node:test`):

```bash
node --test tests/*.test.ts
```

## Contributors

![](https://hub-io-mcells-projects.vercel.app/r/minorcell/mini-claude-code)
