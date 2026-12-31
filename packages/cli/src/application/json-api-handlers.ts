/**
 * Server-side handler types derived from Kim's JSON API contracts.
 *
 * Handlers receive validated request bodies and return values for the HTTP
 * adapter to validate against the corresponding response schema.
 * Event streams are excluded because they have a different lifecycle.
 *
 * @module
 */
import type { z } from 'zod'

import type { ApiContracts } from '@kim/shared'

type HandlerFor<Contract> = Contract extends {
  response: infer Response extends z.ZodType
}
  ? Contract extends { body: infer Body extends z.ZodType }
    ? (request: { body: z.output<Body> }) => Promise<z.input<Response>>
    : () => Promise<z.input<Response>>
  : never

export type JsonApiHandlers = {
  [
    Key in keyof ApiContracts as ApiContracts[Key] extends {
      kind: 'json'
    }
      ? Key
      : never
  ]: HandlerFor<ApiContracts[Key]>
}
