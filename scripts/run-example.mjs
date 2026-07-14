import { runEntry } from "../src/index.mjs";

const host = process.argv[2] ?? "codex";
const execution = await runEntry({
  host,
  entryPath: new URL("../examples/security.entry.mjs", import.meta.url).pathname,
  rawEvent: {
    hook_event_name: "PreToolUse",
    session_id: "example-session",
    turn_id: "example-turn",
    model: "example-model",
    tool_name: "Bash",
    tool_input: { command: "  git status  " },
  },
});

console.log(JSON.stringify(execution.output, null, 2));
