export default async function finalize(context) {
  const audit = context.results.audit;
  const metrics = context.results.metrics;

  return {
    additionalContext: [
      `Audit recorded: ${audit.data.recorded}`,
      `Metrics measured: ${metrics.data.measured}`,
    ],
  };
}
