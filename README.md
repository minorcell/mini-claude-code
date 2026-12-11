# mini-claude-code

简体中文 | [English](./README_en.md)

> 本仓库是一个面向 Agent 开发初学者的教学项目仓库。早期使用 TypeScript + AI SDK 实现，之后尝试过 Golang + Bubble Tea 版本（归档在 `legacy-go` 分支），现在重构为零运行时依赖的纯 TypeScript 实现，保持代码简单、直接、易于阅读。
>
> Bilibili 视频教学：[Agent 到底是什么？从原理、开发到落地的一次真实分享；2026 年 3 月 14 日 - 华中科技大学](https://www.bilibili.com/video/BV1eiwRzPE4n/)
>
> Issue 风格教案：[完整教案 Issue #2](https://github.com/minorcell/mini-claude-code/issues/2)
>
> 交互式教学：[minorcell.dev - 从零构建一个 Mini Claude Code](https://minorcell.dev/tutorials/build-mini-claude-code)
>
> 项目背景与设计笔记：[minorcell.dev/projects/mini-claude-code](https://minorcell.dev/projects/mini-claude-code)

`mini-claude-code` 是一个极简的 Code Agent 教学项目。它不依赖任何第三方运行时库，仅使用原生 `fetch` 与 Node.js 内置模块，在终端内提供代码读取、局部编辑、文本搜索、Shell 执行与长对话摘要压缩能力。

## 工作原理

![mini-claude-code 工作原理](./assets/architecture.svg)

## 快速开始

需要 **Node.js ≥ 22.6**（原生运行 `.ts`）或 **Bun**，无需 `npm install`：

```bash
git clone https://github.com/minorcell/mini-claude-code.git
cd mini-claude-code
cp .env.example .env
# 在 .env 中填入 API_KEY（可选 BASE_URL 和 MODEL）

node src/index.ts
# 或：bun src/index.ts
```

### 环境变量

默认对接标准 OpenAI-compatible `/chat/completions` 接口：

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

## 仓库结构

- `examples/minimal-loop.ts`：单文件 ~100 行极简入门版（仅含 `read_file` + `bash` 与一个 `for` 循环），可直接运行：
  ```bash
  API_KEY=sk-... node examples/minimal-loop.ts "帮我总结一下 package.json"
  ```
- `src/`：完整核心代码（约 800 行）：

| 文件 | 说明 |
| --- | --- |
| [`src/types.ts`](./src/types.ts) | 消息、工具、LLM 响应核心类型 |
| [`src/env.ts`](./src/env.ts) | `.env` 加载与配置读取 |
| [`src/llm.ts`](./src/llm.ts) | 原生 `fetch` 调用 `/chat/completions` |
| [`src/loop.ts`](./src/loop.ts) | 多步 Agent Loop 核心循环 |
| [`src/prompt.ts`](./src/prompt.ts) | System Prompt 与工作区上下文组装 |
| [`src/context.ts`](./src/context.ts) | Token 阈值判断与长历史摘要压缩 |
| [`src/safety.ts`](./src/safety.ts) | 工作区路径保护、危险命令分级、输出截断 |
| [`src/tools/`](./src/tools/index.ts) | 5 个内置工具：`read_file`、`write_file`、`edit_file`、`grep`、`bash` |
| [`src/index.ts`](./src/index.ts) | 终端 REPL（支持 `/help`、`/reset`、`/exit`） |

## 运行测试

使用 Node 内置测试框架 `node:test`：

```bash
node --test tests/*.test.ts
```

## Contributors

![](https://hub-io-mcells-projects.vercel.app/r/minorcell/mini-claude-code)
