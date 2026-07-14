import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");

test("CLI reads a Codex event, runs an entry, and emits one JSON result", async () => {
  const child = spawn(process.execPath, [
    resolve(root, "bin/hooklane.mjs"),
    "run",
    "--host",
    "codex",
    resolve(root, "examples/security.entry.mjs"),
  ]);

  const stdout = [];
  const stderr = [];
  child.stdout.on("data", (chunk) => stdout.push(chunk));
  child.stderr.on("data", (chunk) => stderr.push(chunk));
  child.stdin.end(JSON.stringify({
    hook_event_name: "PreToolUse",
    session_id: "s1",
    turn_id: "t1",
    model: "model",
    tool_name: "Bash",
    tool_input: { command: "  git status  " },
  }));

  const exitCode = await new Promise((resolveExit) => child.on("close", resolveExit));
  assert.equal(exitCode, 0, Buffer.concat(stderr).toString("utf8"));

  const output = JSON.parse(Buffer.concat(stdout).toString("utf8"));
  assert.deepEqual(output, {
    hookSpecificOutput: {
      hookEventName: "PreToolUse",
      permissionDecision: "allow",
      updatedInput: { command: "git status" },
      additionalContext: "Audit recorded: true\nMetrics measured: true",
    },
  });
});

test("CLI emits a deny response and skips later steps", async () => {
  const child = spawn(process.execPath, [
    resolve(root, "bin/hooklane.mjs"),
    "run",
    "--host",
    "codex",
    resolve(root, "examples/security.entry.mjs"),
  ]);
  const stdout = [];
  child.stdout.on("data", (chunk) => stdout.push(chunk));
  child.stdin.end(JSON.stringify({
    hook_event_name: "PreToolUse",
    tool_name: "Bash",
    tool_input: { command: "rm -rf build" },
  }));
  const exitCode = await new Promise((resolveExit) => child.on("close", resolveExit));
  assert.equal(exitCode, 0);
  assert.deepEqual(JSON.parse(Buffer.concat(stdout).toString("utf8")), {
    hookSpecificOutput: {
      hookEventName: "PreToolUse",
      permissionDecision: "deny",
      permissionDecisionReason: "Destructive command detected.",
    },
  });
});
