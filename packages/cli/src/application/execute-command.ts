import type { Command } from '../domain/command.js'

export type CommandExecutor = (command: Command) => Promise<void>

type Dependencies = {
    openChatWindow: () => Promise<void>
    openProvidersWindow: () => Promise<void>
}

export const createCommandExecutor = (
    { openChatWindow, openProvidersWindow }: Dependencies,
): CommandExecutor => async (command) => {
    switch (command.type) {
        case 'new-chat-window':
            await openChatWindow()
            return

        case 'new-providers-window':
            await openProvidersWindow()
            return
    }

    const unhandled: never = command
    throw new Error(`Unhandled command: ${JSON.stringify(unhandled)}`)
}