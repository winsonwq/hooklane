import assert from "node:assert/strict";
import test from "node:test";
import { entry, executeEntry, parallel, series } from "../src/index.mjs";

function baseContext(command = "  git status  ") {
  return {
    host: "test",
    event: "PreToolUse",
    current: { toolInput: { command }, additionalContext: [] },
    original: {},
  };
}

test("series passes updated context and previous results forward", async () => {
  async function normalize(context) {
    return { updatedInput: { command: context.current.toolInput.command.trim() } };
  }

  async function inspect(context) {
    assert.equal(context.current.toolInput.command, "git status");
    assert.equal(context.results.normalize.status, "fulfilled");
    return { additionalContext: "Inspected normalized command." };
  }

  const execution = await executeEntry(entry(series(normalize, inspect)), baseContext());
  assert.deepEqual(execution.result.updatedInput, { command: "git status" });
  assert.deepEqual(execution.result.additionalContext, ["Inspected normalized command."]);
  assert.equal(execution.context.current.toolInput.command, "git status");
});

test("parallel branches share a snapshot and merge before the next step", async () => {
  const order = [];

  async function prepare() {
    return { updatedInput: { command: "prepared" } };
  }

  async function audit(context) {
    order.push("audit:start");
    assert.equal(context.current.toolInput.command, "prepared");
    await new Promise((resolve) => setTimeout(resolve, 20));
    order.push("audit:end");
    return { data: { recorded: true } };
  }

  async function metrics(context) {
    order.push("metrics:start");
    assert.equal(context.current.toolInput.command, "prepared");
    await new Promise((resolve) => setTimeout(resolve, 5));
    order.push("metrics:end");
    return { data: { measured: true } };
  }

  async function finalize(context) {
    assert.equal(context.results.audit.data.recorded, true);
    assert.equal(context.results.metrics.data.measured, true);
    return { additionalContext: "parallel complete" };
  }

  const execution = await executeEntry(
    entry(series(prepare, parallel(audit, metrics), finalize)),
    baseContext(),
  );

  assert.deepEqual(order.slice(0, 2), ["audit:start", "metrics:start"]);
  assert.deepEqual(execution.result.additionalContext, ["parallel complete"]);
});

test("parallel updatedInput conflicts fail explicitly", async () => {
  async function left() {
    return { updatedInput: { command: "left" } };
  }

  async function right() {
    return { updatedInput: { command: "right" } };
  }

  await assert.rejects(
    executeEntry(entry(parallel(left, right)), baseContext()),
    /Parallel updatedInput conflict at: command/,
  );
});

test("a deny result short-circuits later series steps", async () => {
  let called = false;
  async function deny() {
    return { decision: "deny", reason: "blocked" };
  }
  async function later() {
    called = true;
    return {};
  }

  const execution = await executeEntry(entry(series(deny, later)), baseContext());
  assert.equal(called, false);
  assert.equal(execution.result.decision, "deny");
});
