import type { AgentEvent } from "../domain/agent-event.js";

export type AgentSession = {
    subscribe: (listener: (event: AgentEvent) => void) => () => void;
    prompt: (text: string) => Promise<void>;
    close: () => void;
};

export type AgentProvider = {
    startSession: (options: {
        workingDirectory: string;
    }) => Promise<AgentSession>;
};