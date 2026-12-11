# mini-claude-code

简体中文 | [English](./README_en.md)

**零运行时依赖、从零手写的 TypeScript Coding Agent 教学项目。**
Keep it simple. Keep it right. Keep it easy to learn.

> - Bilibili 视频教学：[Agent 到底是什么？从原理、开发到落地的一次真实分享（2026-03-14 · 华中科技大学）](https://www.bilibili.com/video/BV1eiwRzPE4n/)
> - Issue 风格教案：[完整教案 Issue #2](https://github.com/minorcell/mini-claude-code/issues/2)
> - 交互式教学：[minorcell.dev - 从零构建一个 Mini Claude Code](https://minorcell.dev/tutorials/build-mini-claude-code)
> - 项目背景与设计笔记：[minorcell.dev/projects/mini-claude-code](https://minorcell.dev/projects/mini-claude-code)
> - 历史 Go + Bubble Tea 版本已归档至 `legacy-go` 分支。

## 设计理念

作为一个面向初学者的教学项目，本仓库刻意不做多 Provider 适配与复杂 TUI，而是把 Coding Agent 拆解到最小可运行形态，方便你在一个晚上从头读完：

- **零运行时依赖**（`"dependencies": {}`）：全程仅用原生 `fetch` 和 Node.js 内置模块，**Node.js ≥ 22.6** 或 **Bun** 无需 `npm install` 即可直接运行。
- **手写透明 Agent Loop**：[`src/loop.ts`](./src/loop.ts) 完整展示 `user → assistant(tool_calls) → tool → assistant` 循环，没有黑盒封装。
- **单一标准协议**：[`src/llm.ts`](./src/llm.ts) 只对接标准 OpenAI-compatible `/chat/completions`，通过 `API_KEY`、`BASE_URL`、`MODEL` 三个环境变量即可接入 OpenAI / DeepSeek / OpenRouter / Kimi / Ollama。
- **完整的最小安全边界**：工作区路径越界拦截、`edit_file` 唯一匹配校验、工具输出截断、高危 Shell 命令分级拦截/人工确认，以及长对话自动摘要压缩。

## 工作原理

![mini-claude-code 工作原理](./assets/architecture.svg)

## 快速开始

需要 **Node.js ≥ 22.6**（原生运行 `.ts`）或 **Bun**：

```bash
git clone https://github.com/minorcell/mini-claude-code.git
cd mini-claude-code
cp .env.example .env
# 在 .env 中填入 API_KEY（可选 BASE_URL 和 MODEL）

node src/index.ts
# 或：bun src/index.ts
```

### 环境变量（仅 3 个）

| 变量名 | 默认值 | 说明 |
| --- | --- | --- |
| `API_KEY` | *(必填)* | API Key（也兼容 `OPENAI_API_KEY`） |
| `BASE_URL` | `https://api.openai.com/v1` | 任意 OpenAI-compatible 接口地址 |
| `MODEL` | `gpt-4.1-mini` | 模型名称 |

使用 DeepSeek 或本地 Ollama 示例：

```bash
# DeepSeek
API_KEY=sk-... BASE_URL=https://api.deepseek.com/v1 MODEL=deepseek-chat node src/index.ts

# 本地 Ollama
API_KEY=ollama BASE_URL=http://localhost:11434/v1 MODEL=qwen2.5-coder:14b node src/index.ts
```

## 推荐阅读路径

1. **5 分钟入门（单文件 ~100 行）**：先读 [`examples/minimal-loop.ts`](./examples/minimal-loop.ts)，只有 `read_file`、`bash` 和一个 `for` 循环：
   ```bash
   API_KEY=sk-... node examples/minimal-loop.ts "帮我总结一下 package.json"
   ```
2. **完整核心代码（`src/`，约 800 行）**：

| 文件 | 职责 |
| --- | --- |
| [`src/types.ts`](./src/types.ts) | 消息、工具、LLM 响应核心类型 |
| [`src/env.ts`](./src/env.ts) | 极简 `.env` 加载与配置读取 |
| [`src/llm.ts`](./src/llm.ts) | 原生 `fetch` 调用 `/chat/completions` |
| [`src/loop.ts`](./src/loop.ts) | 手写多步 Agent Loop 核心循环 |
| [`src/prompt.ts`](./src/prompt.ts) | System Prompt 与工作区上下文组装 |
| [`src/context.ts`](./src/context.ts) | Token 阈值判断与长历史摘要压缩 |
| [`src/safety.ts`](./src/safety.ts) | 工作区路径保护、危险命令分级、输出截断 |
| [`src/tools/`](./src/tools/index.ts) | 5 个内置工具：`read_file`、`write_file`、`edit_file`、`grep`、`bash` |
| [`src/index.ts`](./src/index.ts) | 极简终端 REPL（支持 `/help`、`/reset`、`/exit`） |

## 运行测试

使用 Node 内置测试框架 `node:test`，同样无需安装依赖：

```bash
node --test tests/*.test.ts
```

## Contributors

![](https://hub-io-mcells-projects.vercel.app/r/minorcell/mini-claude-code)
