import { z } from 'zod'

export const OpenNewWindowAction = z.strictObject({
  type: z.literal('open-new-window'),
})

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

export const CreateNewSessionAction = z.strictObject({
  type: z.literal('create-new-session'),
  workingDirectory: DirectoryPath,
})

export type NewWindowAction = z.output<typeof OpenNewWindowAction>
export type CreateSessionAction = z.output<typeof CreateNewSessionAction>

// Action schemas must have a string literal property 'type'
const actionSchemas = [
  OpenNewWindowAction,
  CreateNewSessionAction,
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
