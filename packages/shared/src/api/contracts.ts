/**
 * Contracts for Kim's local HTTP server API.
 *
 * Each contract describes a route and its successful response. JSON
 * contracts may also define a request body; event-stream contracts define
 * the shape of individual events.
 *
 * The contracts are shared by the server and window-side client. They
 * describe the transport boundary, not the implementation of each operation.
 * Error responses are not yet modeled here.
 *
 * @module
 */
import { z } from 'zod'

import { DirectoryPath } from '../directory-path.js'
import { SessionEventSchema } from '../session-event.js'

export type JsonApiContract = {
  readonly kind: 'json'
  readonly method: 'GET' | 'POST'
  readonly path: `/${string}`
  readonly successStatus: number
  readonly body?: z.ZodType
  readonly response: z.ZodType
}

type ApiContract =
  | JsonApiContract
  | {
      readonly kind: 'event-stream'
      readonly method: 'GET'
      readonly path: `/${string}`
      readonly successStatus: number
      readonly event: z.ZodType
    }

export const apiContracts = {
  health: {
    kind: 'json',
    method: 'GET',
    path: '/health',
    successStatus: 200,
    response: z.strictObject({
      status: z.literal('ok'),
    }),
  },

  openWindow: {
    kind: 'json',
    method: 'POST',
    path: '/windows',
    successStatus: 200,
    response: z.strictObject({
      status: z.literal('started'),
    }),
  },

  createSession: {
    kind: 'json',
    method: 'POST',
    path: '/sessions',
    successStatus: 201,
    body: z.strictObject({
      workingDirectory: DirectoryPath,
    }),
    response: z.strictObject({
      sessionId: z.string(),
    }),
  },

  startPrompt: {
    kind: 'json',
    method: 'POST',
    path: '/prompts',
    successStatus: 202,
    body: z.strictObject({
      sessionId: z.string(),
      runId: z.uuid(),
      text: z.string().refine((text) => text.trim().length > 0, {
        message: 'Prompt must not be empty',
      }),
    }),
    response: z.strictObject({
      status: z.literal('accepted'),
    }),
  },

  events: {
    kind: 'event-stream',
    method: 'GET',
    path: '/events',
    successStatus: 200,
    event: SessionEventSchema,
  },
} as const satisfies Record<string, ApiContract>

export type ApiContracts = typeof apiContracts

export type JsonApiFunction<Contract extends JsonApiContract> =
  Contract extends { body: infer Body extends z.ZodType }
    ? (body: z.input<Body>) => Promise<z.output<Contract['response']>>
    : () => Promise<z.output<Contract['response']>>

export type OpenWindowResponse = z.output<
  typeof apiContracts.openWindow.response
>

export type CreateSessionRequest = z.input<
  typeof apiContracts.createSession.body
>

export type CreateSessionResponse = z.output<
  typeof apiContracts.createSession.response
>

export type StartPromptRequest = z.input<typeof apiContracts.startPrompt.body>

export type StartPromptResponse = z.output<
  typeof apiContracts.startPrompt.response
>