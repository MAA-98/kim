import { z } from 'zod'

export const NewChatWindowCommandSchema = z.strictObject({
    type: z.literal('new-chat-window'),
})

export const NewProvidersWindowCommandSchema = z.strictObject({
    type: z.literal('new-providers-window'),
})

export const CommandSchema = z.discriminatedUnion('type', [
    NewChatWindowCommandSchema,
    NewProvidersWindowCommandSchema,
])

export type Command = z.output<typeof CommandSchema>