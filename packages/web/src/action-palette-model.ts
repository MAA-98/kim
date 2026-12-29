import { ActionSchema } from '@kim/shared'

/**
 * Converts an action type or field name into a readable label.
 *
 * For example, `create-session` becomes `Create session` and
 * `workingDirectory` becomes `Working directory`.
 */
const humanize = (value: string) =>
  value
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/[-_]/g, ' ')
    .replace(/^./, (character) => character.toUpperCase())

/**
 * Derives palette entries and form fields from the shared action schemas.
 *
 * Each action has a `type` field containing exactly one string literal.
 * All other fields become form fields. Their Zod kinds are exposed so the
 * palette can choose a renderer or report an unsupported field.
 *
 * @example
 * // For CreateSessionAction:
 * {
 *   type: 'create-session',
 *   label: 'Create session',
 *   fields: [
 *     {
 *       name: 'workingDirectory',
 *       label: 'Working directory',
 *       kind: 'directory-path',
 *     },
 *   ],
 * }
 */
export const actionOptions = ActionSchema.options.map((schema) => {
  // The shared action contract guarantees exactly one string value.
  const type = [...schema.shape.type.values][0]!

  const fields = Object.entries(schema.shape)
    .filter(([name]) => name !== 'type')
    .map(([name, field]) => {
      const semanticKind = field.meta()?.kimFieldSemanticKind

      if (
        semanticKind !== undefined &&
        (typeof semanticKind !== 'string' || semanticKind.length === 0)
      ) {
        throw new Error(
          `Invariant error: Invalid field kind for ${type}.${name}`,
        )
      }

      return {
        name,
        label: humanize(name),
        kind: semanticKind ?? field._zod.def.type,
      }
    })

  return {
    type,
    label: humanize(type),
    fields,
  }
})

/** A palette entry derived from an action schema. */
export type ActionOption = (typeof actionOptions)[number]
