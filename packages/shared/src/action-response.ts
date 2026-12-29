import { z } from 'zod'

export const EffectValueSchema = z.discriminatedUnion('type', [
  z.object({
    type: z.literal('new-window-process-started'),
  }),
  z.object({
    type: z.literal('session-created'),
    sessionId: z.string(),
  }),
  z.object({
    type: z.literal('prompt-started'),
  }),
])

export const ActionResponseSchema = z.object({
  effects: z.array(EffectValueSchema),
})

export type EffectValue = z.infer<typeof EffectValueSchema>
export type ActionResponse = z.infer<typeof ActionResponseSchema>
