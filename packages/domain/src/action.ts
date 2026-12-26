import { z } from 'zod'

export const NewSessionAction = z.strictObject({
  type: z.literal('create-new-session'),
})

export type NewSessionAction = z.output<typeof NewSessionAction>

export const Action = z.discriminatedUnion('type', [
  NewSessionAction
])

export type Action = z.output<typeof Action>
