import { z } from 'zod'

export const SessionEventSchema = z.discriminatedUnion('type', [
  z.object({
    type: z.literal('assistant-text-delta'),
    sessionId: z.string(),
    runId: z.string().uuid(),
    delta: z.string(),
  }),
  z.object({
    type: z.literal('session-settled'),
    sessionId: z.string(),
    runId: z.string().uuid(),
  }),
  z.object({
    type: z.literal('prompt-finished'),
    sessionId: z.string(),
    runId: z.string().uuid(),
  }),
  z.object({
    type: z.literal('prompt-failed'),
    sessionId: z.string(),
    runId: z.string().uuid(),
    message: z.string(),
  }),
  z.object({
    type: z.literal('assistant-message-completed'),
    sessionId: z.string(),
    runId: z.string().uuid(),
    text: z.string(),
    stopReason: z.string(),
  }),
])

export type SessionEvent = z.infer<typeof SessionEventSchema>
