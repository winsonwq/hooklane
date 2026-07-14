import { HookAdapter } from "./base.mjs";
import {
  commonCodec,
  contextCodec,
  codexPermissionRequestCodec,
  createPreToolUseCodec,
  postToolUseCodec,
  stopCodec,
  userPromptSubmitCodec,
} from "./codecs.mjs";

const preToolUseCodec = createPreToolUseCodec({
  host: "codex",
  decisions: ["allow", "deny"],
});

export class CodexAdapter extends HookAdapter {
  constructor() {
    super("codex");
    this
      .register(["PreToolUse"], preToolUseCodec)
      .register(["PermissionRequest"], codexPermissionRequestCodec)
      .register(["PostToolUse"], postToolUseCodec)
      .register(["SessionStart", "SubagentStart"], contextCodec)
      .register(["UserPromptSubmit"], userPromptSubmitCodec)
      .register(["Stop", "SubagentStop"], stopCodec)
      .register(["PreCompact", "PostCompact"], commonCodec);
  }
}
