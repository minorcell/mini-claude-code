import assert from "node:assert/strict"
import { resolve } from "node:path"
import { describe, it } from "node:test"
import { detectDanger, isSensitivePath, resolveSafePath, truncateOutput } from "../src/safety.ts"

describe("safety", () => {
  it("resolves paths inside workspace and blocks traversal", () => {
    const cwd = "/tmp/demo-workspace"
    assert.equal(resolveSafePath("src/index.ts", cwd), resolve(cwd, "src/index.ts"))
    assert.equal(resolveSafePath(".", cwd), resolve(cwd))
    assert.throws(() => resolveSafePath("../etc/passwd", cwd), /escapes workspace/)
    assert.throws(() => resolveSafePath("/etc/passwd", cwd), /escapes workspace/)
  })

  it("classifies shell commands by danger level", () => {
    assert.equal(detectDanger("git status"), "safe")
    assert.equal(detectDanger("npm test"), "safe")
    assert.equal(detectDanger("rm -rf ./dist"), "confirm")
    assert.equal(detectDanger("git push origin main --force"), "confirm")
    assert.equal(detectDanger("rm -rf /"), "block")
    assert.equal(detectDanger("sudo shutdown -h now"), "block")
  })

  it("detects sensitive files", () => {
    assert.equal(isSensitivePath(".env"), true)
    assert.equal(isSensitivePath("config/.env.production"), true)
    assert.equal(isSensitivePath("secrets.json"), true)
    assert.equal(isSensitivePath("src/index.ts"), false)
  })

  it("truncates long output while keeping head and tail", () => {
    const long = "A".repeat(100) + "B".repeat(100)
    const out = truncateOutput(long, 60)
    assert.match(out, /^A+/)
    assert.match(out, /truncated 140 chars/)
    assert.match(out, /B+$/)
  })
})
