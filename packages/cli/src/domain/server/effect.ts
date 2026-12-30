import { z } from 'zod'

export const StartPromptEffectSchema = z.strictObject({
  type: z.literal('start-prompt'),
  sessionId: z.string(),
  runId: z.string().uuid(),
  text: z.string().min(1),
})

export const EffectSchema = z.discriminatedUnion('type', [
  StartPromptEffectSchema,
])

export type Effect = z.output<typeof EffectSchema>
