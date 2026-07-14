export class HookAdapter {
  constructor(name) {
    this.name = name;
    this.codecs = new Map();
  }

  register(events, codec) {
    for (const event of events) this.codecs.set(event, codec);
    return this;
  }

  decode(raw) {
    return {
      host: this.name,
      event: raw.hook_event_name,
      sessionId: raw.session_id,
      turnId: raw.turn_id,
      model: raw.model,
      permissionMode: raw.permission_mode,
      tool: raw.tool_name
        ? {
            name: raw.tool_name,
            input: structuredClone(raw.tool_input),
            response: structuredClone(raw.tool_response),
            useId: raw.tool_use_id,
          }
        : undefined,
      prompt: raw.prompt,
      agent: raw.agent_id
        ? { id: raw.agent_id, type: raw.agent_type }
        : undefined,
      current: {
        toolInput: structuredClone(raw.tool_input),
        additionalContext: [],
      },
      original: raw,
    };
  }

  encode(event, result) {
    const codec = this.codecs.get(event);
    if (!codec) throw new Error(`${this.name} does not support hook event "${event}".`);
    return codec.encode({ event, result });
  }
}
