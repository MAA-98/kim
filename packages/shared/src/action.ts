import { z } from 'zod'

/**
 * An absolute macOS directory path.
 *
 * This validates the path's syntax, not whether the directory exists.
 */
export const DirectoryPath = z
  .string()
  .regex(/^\/[^\0]*$/, 'Enter an absolute directory path')
  .meta({ kimFieldSemanticKind: 'directory-path' })

export type DirectoryPath = z.output<typeof DirectoryPath>

export const StartPromptAction = z.strictObject({
  type: z.literal('start-prompt'),
  sessionId: z.string(),
  runId: z.string().uuid(),
  text: z.string().refine((text) => text.trim().length > 0, {
    message: 'Prompt must not be empty',
  }),
})

export type StartPromptAction = z.output<typeof StartPromptAction>

// Action schemas must have a string literal property 'type'
const actionSchemas = [
  StartPromptAction,
] as const satisfies readonly {
  shape: { type: z.ZodLiteral<string> }
}[]

for (const schema of actionSchemas) {
  if (schema.shape.type.values.size !== 1) {
    throw new Error('Each action must have exactly one type value')
  }
}

export const ActionSchema = z.discriminatedUnion('type', actionSchemas)
export type Action = z.output<typeof ActionSchema>
