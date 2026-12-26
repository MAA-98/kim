import { z } from 'zod'

export const NewWindowEffectSchema = z.strictObject({
  type: z.literal('open-new-window'),
})

export const EffectSchema = z.discriminatedUnion('type', [
  NewWindowEffectSchema,
])

export type Effect = z.output<typeof EffectSchema>
