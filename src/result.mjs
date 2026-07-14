const DECISION_WEIGHT = Object.freeze({
  allow: 1,
  ask: 2,
  defer: 3,
  block: 4,
  deny: 5,
});

export function result(value = {}) {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new TypeError("A hook result must be an object.");
  }

  return value;
}

export function normalizeResult(value) {
  if (value === undefined || value === null) return {};
  return result(value);
}

export function mergeResults(left = {}, right = {}, options = {}) {
  const merged = { ...left, ...right };

  merged.decision = mergeDecision(left.decision, right.decision);
  merged.reason = reasonForWinningDecision(left, right, merged.decision);

  const contexts = [
    ...toArray(left.additionalContext),
    ...toArray(right.additionalContext),
  ];

  if (contexts.length) merged.additionalContext = contexts;
  else delete merged.additionalContext;

  if (left.updatedInput && right.updatedInput && options.parallel) {
    const conflicts = findConflicts(left.updatedInput, right.updatedInput);
    if (conflicts.length) {
      throw new Error(`Parallel updatedInput conflict at: ${conflicts.join(", ")}`);
    }
    merged.updatedInput = deepMerge(left.updatedInput, right.updatedInput);
  }

  if (left.continue === false || right.continue === false) merged.continue = false;
  if (right.stopReason === undefined && left.stopReason !== undefined) {
    merged.stopReason = left.stopReason;
  }
  if (right.systemMessage === undefined && left.systemMessage !== undefined) {
    merged.systemMessage = left.systemMessage;
  }

  delete merged.data;
  return removeUndefined(merged);
}

function mergeDecision(left, right) {
  if (!left) return right;
  if (!right) return left;
  return DECISION_WEIGHT[right] > DECISION_WEIGHT[left] ? right : left;
}

function reasonForWinningDecision(left, right, decision) {
  if (right.decision === decision && right.reason !== undefined) return right.reason;
  if (left.decision === decision && left.reason !== undefined) return left.reason;
  return right.reason ?? left.reason;
}

function toArray(value) {
  if (value === undefined || value === null || value === "") return [];
  return Array.isArray(value) ? value : [value];
}

function findConflicts(left, right, prefix = "") {
  const conflicts = [];
  for (const key of Object.keys(left)) {
    if (!(key in right)) continue;
    const path = prefix ? `${prefix}.${key}` : key;
    if (isPlainObject(left[key]) && isPlainObject(right[key])) {
      conflicts.push(...findConflicts(left[key], right[key], path));
    } else if (!Object.is(left[key], right[key])) {
      conflicts.push(path);
    }
  }
  return conflicts;
}

function deepMerge(left, right) {
  const output = { ...left };
  for (const [key, value] of Object.entries(right)) {
    output[key] = isPlainObject(output[key]) && isPlainObject(value)
      ? deepMerge(output[key], value)
      : value;
  }
  return output;
}

function isPlainObject(value) {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

export function removeUndefined(value) {
  if (Array.isArray(value)) return value.map(removeUndefined);
  if (!isPlainObject(value)) return value;
  return Object.fromEntries(
    Object.entries(value)
      .filter(([, child]) => child !== undefined)
      .map(([key, child]) => [key, removeUndefined(child)]),
  );
}
