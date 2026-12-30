import { z } from 'zod'

import { ActionSchema } from '../action.js'
import { ActionResponseSchema } from '../action-response.js'
import { SessionEventSchema } from '../session-event.js'

type ApiContract =
  | {
      readonly kind: 'json'
      readonly method: 'GET' | 'POST'
      readonly path: `/${string}`
      readonly body?: z.ZodType
      readonly response: z.ZodType
    }
  | {
      readonly kind: 'event-stream'
      readonly method: 'GET'
      readonly path: `/${string}`
      readonly event: z.ZodType
    }

export const apiContracts = {
  health: {
    kind: 'json',
    method: 'GET',
    path: '/health',
    response: z.object({ status: z.literal('ok') }),
  },
  action: {
    kind: 'json',
    method: 'POST',
    path: '/action',
    body: ActionSchema,
    response: ActionResponseSchema,
  },
  events: {
    kind: 'event-stream',
    method: 'GET',
    path: '/events',
    event: SessionEventSchema,
  },
} as const satisfies Record<string, ApiContract>
