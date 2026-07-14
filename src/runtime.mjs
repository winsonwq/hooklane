import { isNode } from "./dsl.mjs";
import { mergeResults, normalizeResult } from "./result.mjs";

export async function executeEntry(definition, initialContext, options = {}) {
  if (!isNode(definition, "entry")) {
    throw new TypeError("The module default export must be created with entry().");
  }

  const context = createRuntimeContext(initialContext, options.signal);
  const execution = await executeNode(definition.flow, context, "entry");

  return {
    result: execution.aggregate,
    context,
  };
}

function createRuntimeContext(input, signal) {
  return {
    ...input,
    current: structuredClone(input.current ?? {}),
    results: { ...(input.results ?? {}) },
    previous: null,
    signal,
  };
}

async function executeNode(node, context, path) {
  if (typeof node === "function") return executeFunction(node, context, path);
  if (isNode(node, "entry")) return executeNode(node.flow, context, `${path}.entry`);
  if (isNode(node, "series")) return executeSeries(node.steps, context, path);
  if (isNode(node, "parallel")) return executeParallel(node.steps, context, path);
  throw new TypeError(`Unsupported flow step at ${path}.`);
}

async function executeFunction(step, context, path) {
  const name = step.displayName || step.name || path;
  const startedAt = performance.now();

  try {
    const output = normalizeResult(await step(context));
    const record = {
      name,
      status: "fulfilled",
      durationMs: performance.now() - startedAt,
      output,
      data: output.data,
    };

    recordResult(context, name, record);
    applyResult(context, output);
    context.previous = record;
    return { aggregate: withoutData(output), records: { [name]: record } };
  } catch (error) {
    const record = {
      name,
      status: "rejected",
      durationMs: performance.now() - startedAt,
      error,
    };
    recordResult(context, name, record);
    context.previous = record;
    throw error;
  }
}

async function executeSeries(steps, context, path) {
  let aggregate = {};
  const records = {};

  for (const [index, step] of steps.entries()) {
    const execution = await executeNode(step, context, `${path}.series[${index}]`);
    aggregate = mergeResults(aggregate, execution.aggregate);
    Object.assign(records, execution.records);
    if (aggregate.continue === false || ["deny", "block"].includes(aggregate.decision)) break;
  }

  return { aggregate, records };
}

async function executeParallel(steps, context, path) {
  const snapshots = steps.map(() => cloneContext(context));
  const executions = await Promise.all(
    steps.map((step, index) => executeNode(step, snapshots[index], `${path}.parallel[${index}]`)),
  );

  let aggregate = {};
  const records = {};
  for (const execution of executions) {
    aggregate = mergeResults(aggregate, execution.aggregate, { parallel: true });
    for (const [name, record] of Object.entries(execution.records)) {
      if (name in records || name in context.results) {
        throw new Error(`Duplicate hook step name: ${name}`);
      }
      records[name] = record;
    }
  }

  Object.assign(context.results, records);
  applyResult(context, aggregate);
  context.previous = {
    name: path,
    status: "fulfilled",
    parallel: true,
    results: records,
    output: aggregate,
  };

  return { aggregate, records };
}

function cloneContext(context) {
  return {
    ...context,
    current: structuredClone(context.current),
    results: { ...context.results },
    previous: context.previous,
  };
}

function recordResult(context, name, record) {
  if (name in context.results) throw new Error(`Duplicate hook step name: ${name}`);
  context.results[name] = record;
}

function applyResult(context, output) {
  if (output.updatedInput !== undefined) {
    context.current.toolInput = structuredClone(output.updatedInput);
  }
  if (output.additionalContext !== undefined) {
    context.current.additionalContext = [
      ...(context.current.additionalContext ?? []),
      ...(Array.isArray(output.additionalContext)
        ? output.additionalContext
        : [output.additionalContext]),
    ];
  }
  if (output.decision !== undefined) context.current.decision = output.decision;
  if (output.reason !== undefined) context.current.reason = output.reason;
  if (output.continue !== undefined) context.current.continue = output.continue;
}

function withoutData(output) {
  const { data: _data, ...rest } = output;
  return rest;
}
