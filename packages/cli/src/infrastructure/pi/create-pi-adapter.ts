import {
    createAgentSession,
    DefaultResourceLoader,
    getAgentDir,
    SessionManager,
} from "@earendil-works/pi-coding-agent";

import type { AgentProvider } from "../../application/agent-provider.js";

export const createPiProvider = (): AgentProvider => ({
    async startSession({ workingDirectory }) {
        const resourceLoader = new DefaultResourceLoader({
            cwd: workingDirectory,
            agentDir: getAgentDir(),
            noExtensions: true,
            noSkills: true,
            noPromptTemplates: true,
            noContextFiles: true,
        });

        await resourceLoader.reload();

        const { session } = await createAgentSession({
            cwd: workingDirectory,
            resourceLoader,
            sessionManager: SessionManager.inMemory(),
            noTools: "all",
        });

        return {
            subscribe(listener) {
                return session.subscribe((event) => {
                    if (
                        event.type === "message_update" &&
                        event.assistantMessageEvent.type === "text_delta"
                    ) {
                        listener({
                            type: "text-delta",
                            text: event.assistantMessageEvent.delta,
                        });
                    }

                    if (
                        event.type === "message_end" &&
                        event.message.role === "assistant" &&
                        event.message.stopReason === "error"
                    ) {
                        listener({
                            type: "assistant-message-error",
                            message: event.message.errorMessage ?? "Unknown assistant error",
                        });
                    }
                });
            },

            prompt: (text) => session.prompt(text),
            close: () => session.dispose(),
        };
    },
});