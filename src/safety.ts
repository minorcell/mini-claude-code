import { isAbsolute, relative, resolve } from "node:path"

export type DangerLevel = "safe" | "confirm" | "block"

const BLOCK_PATTERNS: RegExp[] = [
  /rm\s+-\S*r\S*f\s+(\/|~|\$HOME)(\s|$)/,
  /dd\s+if=.*of=\/dev\//,
  /mkfs\./,
  />\s*\/dev\/(sda|hda|nvme)/,
  /\b(shutdown|reboot|halt)\b/,
]

const CONFIRM_PATTERNS: RegExp[] = [
  /\brm\s+-\S*[rf]/,
  /\bsudo\s+/,
  /curl\s+.*\|\s*(sh|bash|zsh)/,
  /wget\s+.*\|\s*(sh|bash|zsh)/,
  /\bnpm\s+publish\b/,
  /\bgit\s+push\s+.*--force/,
  /\bgit\s+reset\s+--hard\b/,
]

const SENSITIVE_PATTERNS: RegExp[] = [
  /(^|\/)\.env(\.|$)/,
  /\.aws\/credentials$/,
  /\.ssh\/(id_rsa|id_ed25519)$/,
  /secrets?\.(json|ya?ml)$/i,
]

export function detectDanger(command: string): DangerLevel {
  if (BLOCK_PATTERNS.some((p) => p.test(command))) return "block"
  if (CONFIRM_PATTERNS.some((p) => p.test(command))) return "confirm"
  return "safe"
}

export function isSensitivePath(filePath: string): boolean {
  const normalized = filePath.replaceAll("\\", "/")
  return SENSITIVE_PATTERNS.some((p) => p.test(normalized))
}

/**
 * Resolve a user/model-supplied path and guarantee it stays inside `cwd`.
 */
export function resolveSafePath(inputPath: string, cwd = process.cwd()): string {
  const root = resolve(cwd)
  const target = resolve(root, inputPath)
  const rel = relative(root, target)

  if (rel.startsWith("..") || isAbsolute(rel)) {
    throw new Error(`Path escapes workspace: "${inputPath}" -> "${target}"`)
  }
  return target
}

/**
 * Truncate long tool output while keeping both head and tail context.
 */
export function truncateOutput(text: string, maxChars = 12_000): string {
  if (text.length <= maxChars) return text
  const half = Math.floor(maxChars / 2)
  const omitted = text.length - maxChars
  return `${text.slice(0, half)}\n\n... [truncated ${omitted} chars] ...\n\n${text.slice(-half)}`
}
