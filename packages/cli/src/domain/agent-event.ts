export type AgentEvent =
    | { type: "text-delta"; text: string }
    | { type: "assistant-message-error"; message: string };