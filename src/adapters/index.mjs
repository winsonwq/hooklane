import { ClaudeCodeAdapter } from "./claude-code.mjs";
import { CodexAdapter } from "./codex.mjs";

export { ClaudeCodeAdapter, CodexAdapter };

export function createAdapter(host) {
  if (host === "codex") return new CodexAdapter();
  if (host === "claude" || host === "claude-code") return new ClaudeCodeAdapter();
  throw new Error(`Unknown host "${host}". Expected "codex" or "claude-code".`);
}
