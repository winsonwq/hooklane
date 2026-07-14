import { pathToFileURL } from "node:url";
import { resolve } from "node:path";
import { createAdapter } from "./adapters/index.mjs";
import { executeEntry } from "./runtime.mjs";

export async function runEntry({ host, entryPath, rawEvent, signal }) {
  const adapter = createAdapter(host);
  const moduleUrl = pathToFileURL(resolve(entryPath)).href;
  const definition = (await import(moduleUrl)).default;
  const initialContext = adapter.decode(rawEvent);
  const execution = await executeEntry(definition, initialContext, { signal });

  return {
    output: adapter.encode(initialContext.event, execution.result),
    result: execution.result,
    context: execution.context,
  };
}
