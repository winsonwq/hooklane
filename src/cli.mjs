import { runEntry } from "./runner.mjs";

export async function main(args, io = defaultIo()) {
  try {
    const options = parseArgs(args);
    const rawEvent = JSON.parse(await io.readStdin());
    const execution = await runEntry({
      host: options.host,
      entryPath: options.entryPath,
      rawEvent,
    });
    io.writeStdout(`${JSON.stringify(execution.output)}\n`);
  } catch (error) {
    io.writeStderr(`[hooklane] ${error.message}\n`);
    io.setExitCode(1);
  }
}

export function parseArgs(args) {
  if (args[0] !== "run") throw new Error("Usage: hooklane run --host <codex|claude-code> <entry.mjs>");
  const hostIndex = args.indexOf("--host");
  const host = hostIndex >= 0 ? args[hostIndex + 1] : undefined;
  const positional = args.slice(1).filter((arg, index, all) => {
    const absoluteIndex = index + 1;
    return arg !== "--host" && absoluteIndex !== hostIndex + 1;
  });
  const entryPath = positional.at(-1);
  if (!host || !entryPath) throw new Error("Usage: hooklane run --host <codex|claude-code> <entry.mjs>");
  return { host, entryPath };
}

function defaultIo() {
  return {
    async readStdin() {
      const chunks = [];
      for await (const chunk of process.stdin) chunks.push(chunk);
      return Buffer.concat(chunks).toString("utf8");
    },
    writeStdout(value) {
      process.stdout.write(value);
    },
    writeStderr(value) {
      process.stderr.write(value);
    },
    setExitCode(value) {
      process.exitCode = value;
    },
  };
}
