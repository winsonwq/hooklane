const NODE = Symbol.for("hooklane.node");

function node(kind, fields) {
  return Object.freeze({ [NODE]: true, kind, ...fields });
}

function compact(steps) {
  return steps.flat(Infinity).filter((step) => step !== undefined && step !== null);
}

export function entry(flow) {
  return node("entry", { flow });
}

export function series(...steps) {
  return node("series", { steps: compact(steps) });
}

export function parallel(...steps) {
  return node("parallel", { steps: compact(steps) });
}

export function isNode(value, kind) {
  return Boolean(value?.[NODE]) && (!kind || value.kind === kind);
}
