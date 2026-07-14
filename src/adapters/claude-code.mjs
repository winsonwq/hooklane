import { HookAdapter } from "./base.mjs";
import {
  blockingCodec,
  commonCodec,
  contextCodec,
  claudePermissionRequestCodec,
  createPreToolUseCodec,
  postToolUseCodec,
  stopCodec,
  userPromptSubmitCodec,
} from "./codecs.mjs";

const preToolUseCodec = createPreToolUseCodec({
  host: "claude-code",
  decisions: ["allow", "deny", "ask", "defer"],
});

export class ClaudeCodeAdapter extends HookAdapter {
  constructor() {
    super("claude-code");
    this
      .register(["PreToolUse"], preToolUseCodec)
      .register(["PermissionRequest"], claudePermissionRequestCodec)
      .register(["PostToolUse", "PostToolUseFailure", "PostToolBatch"], postToolUseCodec)
      .register(["SessionStart", "Setup", "SubagentStart"], contextCodec)
      .register(["UserPromptSubmit"], userPromptSubmitCodec)
      .register(["Stop", "SubagentStop"], stopCodec)
      .register(["PreCompact"], blockingCodec)
      .register(["PostCompact"], commonCodec);
  }
}
