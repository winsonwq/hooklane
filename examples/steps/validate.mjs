export default async function validate(context) {
  const command = context.current.toolInput?.command ?? "";
  if (/\brm\s+-rf\b/.test(command)) {
    return {
      decision: "deny",
      reason: "Destructive command detected.",
    };
  }

  return {
    updatedInput: {
      ...context.current.toolInput,
      command: command.trim(),
    },
  };
}
