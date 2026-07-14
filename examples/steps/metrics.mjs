export default async function metrics(context) {
  return {
    data: {
      host: context.host,
      measured: true,
    },
  };
}
