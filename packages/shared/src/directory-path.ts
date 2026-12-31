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
