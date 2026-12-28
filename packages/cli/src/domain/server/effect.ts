import { z } from 'zod'

import { DirectoryPath } from '@kim/shared'

export const NewWindowEffectSchema = z.strictObject({
  type: z.literal('open-new-window'),
})

export const CreateNewSessionEffectSchema = z.strictObject({
  type: z.literal('create-new-session'),
  workingDirectory: DirectoryPath,
})

export const EffectSchema = z.discriminatedUnion('type', [
  NewWindowEffectSchema,
  CreateNewSessionEffectSchema,
])

export type Effect = z.output<typeof EffectSchema>
