import assert from "node:assert/strict";
import test from "node:test";
import { ClaudeCodeAdapter, CodexAdapter } from "../src/index.mjs";

for (const Adapter of [CodexAdapter, ClaudeCodeAdapter]) {
  test(`${Adapter.name} encodes PreToolUse deny`, () => {
    const adapter = new Adapter();
    assert.deepEqual(
      adapter.encode("PreToolUse", { decision: "deny", reason: "Dangerous command." }),
      {
        hookSpecificOutput: {
          hookEventName: "PreToolUse",
          permissionDecision: "deny",
          permissionDecisionReason: "Dangerous command.",
        },
      },
    );
  });

  test(`${Adapter.name} encodes PreToolUse updatedInput`, () => {
    const adapter = new Adapter();
    assert.deepEqual(
      adapter.encode("PreToolUse", { updatedInput: { command: "git status" } }),
      {
        hookSpecificOutput: {
          hookEventName: "PreToolUse",
          permissionDecision: "allow",
          updatedInput: { command: "git status" },
        },
      },
    );
  });
}

test("CodexAdapter encodes PermissionRequest decisions", () => {
  const adapter = new CodexAdapter();
  assert.deepEqual(
    adapter.encode("PermissionRequest", { decision: "deny", reason: "Policy denied." }),
    {
      hookSpecificOutput: {
        hookEventName: "PermissionRequest",
        decision: { behavior: "deny", message: "Policy denied." },
      },
    },
  );
});

test("CodexAdapter rejects unsupported PreToolUse decisions", () => {
  const adapter = new CodexAdapter();
  assert.throws(
    () => adapter.encode("PreToolUse", { decision: "ask", reason: "Review this." }),
    /codex does not support PreToolUse decision "ask"/,
  );
});

test("ClaudeCodeAdapter supports PermissionRequest input updates", () => {
  const adapter = new ClaudeCodeAdapter();
  assert.deepEqual(
    adapter.encode("PermissionRequest", {
      decision: "allow",
      updatedInput: { command: "npm run lint" },
    }),
    {
      hookSpecificOutput: {
        hookEventName: "PermissionRequest",
        decision: {
          behavior: "allow",
          updatedInput: { command: "npm run lint" },
        },
      },
    },
  );
});

test("CodexAdapter decodes a raw event", () => {
  const adapter = new CodexAdapter();
  const context = adapter.decode({
    hook_event_name: "PreToolUse",
    session_id: "s1",
    turn_id: "t1",
    model: "model",
    tool_name: "Bash",
    tool_input: { command: "git status" },
  });

  assert.equal(context.host, "codex");
  assert.equal(context.event, "PreToolUse");
  assert.equal(context.current.toolInput.command, "git status");
  assert.equal(context.tool.name, "Bash");
});
