import { removeUndefined } from "../result.mjs";

export function createPreToolUseCodec({ host, decisions }) {
  return {
    encode({ event, result }) {
      const requested = result.decision
        ?? (result.updatedInput !== undefined ? "allow" : undefined);
      if (requested && !decisions.includes(requested)) {
        throw new Error(`${host} does not support PreToolUse decision "${requested}".`);
      }

      return removeUndefined({
        systemMessage: result.systemMessage,
        hookSpecificOutput: removeUndefined({
          hookEventName: event,
          permissionDecision: requested,
          permissionDecisionReason: result.reason,
          updatedInput: requested === "allow" ? result.updatedInput : undefined,
          additionalContext: joinContext(result.additionalContext),
        }),
      });
    },
  };
}

export const codexPermissionRequestCodec = {
  encode({ event, result }) {
    const behavior = result.decision === "deny"
      ? "deny"
      : result.decision === "allow"
        ? "allow"
        : undefined;

    return removeUndefined({
      systemMessage: result.systemMessage,
      hookSpecificOutput: behavior
        ? {
            hookEventName: event,
            decision: removeUndefined({
              behavior,
              message: behavior === "deny" ? result.reason : undefined,
            }),
          }
        : undefined,
    });
  },
};

export const claudePermissionRequestCodec = {
  encode({ event, result }) {
    const behavior = result.decision === "deny"
      ? "deny"
      : result.decision === "allow"
        ? "allow"
        : undefined;

    return removeUndefined({
      systemMessage: result.systemMessage,
      hookSpecificOutput: behavior
        ? {
            hookEventName: event,
            decision: removeUndefined({
              behavior,
              message: behavior === "deny" ? result.reason : undefined,
              interrupt: behavior === "deny" ? result.interrupt : undefined,
              updatedInput: behavior === "allow" ? result.updatedInput : undefined,
              updatedPermissions: behavior === "allow" ? result.updatedPermissions : undefined,
            }),
          }
        : undefined,
    });
  },
};

export const contextCodec = {
  encode({ event, result }) {
    return removeUndefined({
      continue: result.continue,
      stopReason: result.stopReason,
      systemMessage: result.systemMessage,
      hookSpecificOutput: result.additionalContext !== undefined
        ? {
            hookEventName: event,
            additionalContext: joinContext(result.additionalContext),
          }
        : undefined,
    });
  },
};

export const stopCodec = {
  encode({ result }) {
    return removeUndefined({
      decision: result.decision === "block" ? "block" : undefined,
      reason: result.reason,
      continue: result.continue,
      stopReason: result.stopReason,
      systemMessage: result.systemMessage,
    });
  },
};

export const userPromptSubmitCodec = {
  encode({ event, result }) {
    return removeUndefined({
      decision: result.decision === "block" ? "block" : undefined,
      reason: result.reason,
      continue: result.continue,
      stopReason: result.stopReason,
      systemMessage: result.systemMessage,
      hookSpecificOutput: result.additionalContext !== undefined
        ? {
            hookEventName: event,
            additionalContext: joinContext(result.additionalContext),
          }
        : undefined,
    });
  },
};

export const blockingCodec = {
  encode({ result }) {
    return removeUndefined({
      decision: result.decision === "block" ? "block" : undefined,
      reason: result.reason,
      continue: result.continue,
      stopReason: result.stopReason,
      systemMessage: result.systemMessage,
    });
  },
};

export const postToolUseCodec = {
  encode({ event, result }) {
    return removeUndefined({
      decision: result.decision === "block" ? "block" : undefined,
      reason: result.reason,
      continue: result.continue,
      stopReason: result.stopReason,
      systemMessage: result.systemMessage,
      hookSpecificOutput: result.additionalContext !== undefined
        ? {
            hookEventName: event,
            additionalContext: joinContext(result.additionalContext),
          }
        : undefined,
    });
  },
};

export const commonCodec = {
  encode({ result }) {
    return removeUndefined({
      continue: result.continue,
      stopReason: result.stopReason,
      systemMessage: result.systemMessage,
    });
  },
};

function joinContext(value) {
  return Array.isArray(value) ? value.filter(Boolean).join("\n") : value;
}
