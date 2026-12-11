import assert from "node:assert/strict"
import { mkdtemp, readFile, rm } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { after, before, describe, it } from "node:test"
import { executeTool } from "../src/tools/index.ts"
import type { ToolContext } from "../src/types.ts"

describe("tools", () => {
  let cwd = ""
  let ctx: ToolContext

  before(async () => {
    cwd = await mkdtemp(join(tmpdir(), "mini-claude-code-test-"))
    ctx = { cwd, confirm: async () => false }
  })

  after(async () => {
    await rm(cwd, { recursive: true, force: true })
  })

  it("writes, reads, edits, and greps files", async () => {
    const writeRes = await executeTool(
      "write_file",
      JSON.stringify({ path: "hello.txt", content: "line1\nhello world\nline3\n" }),
      ctx,
    )
    assert.match(writeRes, /Wrote/)

    const readRes = await executeTool("read_file", JSON.stringify({ path: "hello.txt" }), ctx)
    assert.match(readRes, /2 \| hello world/)

    const editRes = await executeTool(
      "edit_file",
      JSON.stringify({ path: "hello.txt", old_string: "hello world", new_string: "hello agent" }),
      ctx,
    )
    assert.match(editRes, /successfully/)

    const content = await readFile(join(cwd, "hello.txt"), "utf8")
    assert.equal(content, "line1\nhello agent\nline3\n")

    const grepRes = await executeTool("grep", JSON.stringify({ pattern: "hello agent" }), ctx)
    assert.match(grepRes, /hello\.txt:2: hello agent/)
  })

  it("rejects non-unique edit_file matches", async () => {
    await executeTool(
      "write_file",
      JSON.stringify({ path: "dup.txt", content: "foo\nfoo\n" }),
      ctx,
    )
    const errRes = await executeTool(
      "edit_file",
      JSON.stringify({ path: "dup.txt", old_string: "foo", new_string: "bar" }),
      ctx,
    )
    assert.match(errRes, /multiple times/)
  })

  it("runs safe bash commands and blocks dangerous ones", async () => {
    const okRes = await executeTool("bash", JSON.stringify({ command: "echo ok" }), ctx)
    assert.equal(okRes, "ok")

    const blocked = await executeTool("bash", JSON.stringify({ command: "rm -rf /" }), ctx)
    assert.match(blocked, /Blocked dangerous command/)

    const cancelled = await executeTool("bash", JSON.stringify({ command: "rm -rf tmp" }), ctx)
    assert.match(cancelled, /Cancelled by user/)
  })
})
