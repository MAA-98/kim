import { z } from 'zod'

import { DirectoryPath } from '@kim/shared'

export const NewWindowEffectSchema = z.strictObject({
  type: z.literal('open-new-window'),
})

export const CreateNewSessionEffectSchema = z.strictObject({
  type: z.literal('create-new-session'),
  workingDirectory: DirectoryPath,
})

export const StartPromptEffectSchema = z.strictObject({
  type: z.literal('start-prompt'),
  sessionId: z.string(),
  runId: z.string().uuid(),
  text: z.string().min(1),
})

export const EffectSchema = z.discriminatedUnion('type', [
  NewWindowEffectSchema,
  CreateNewSessionEffectSchema,
  StartPromptEffectSchema,
])

export type Effect = z.output<typeof EffectSchema>
