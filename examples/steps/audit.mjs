export default async function audit(context) {
  return {
    data: {
      event: context.event,
      command: context.current.toolInput?.command,
      recorded: true,
    },
  };
}
