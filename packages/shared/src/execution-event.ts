import { z } from 'zod'

export const ExecutionEventSchema = z.discriminatedUnion('type', [
  z.object({
    type: z.literal('new-window-process-started'),
  }),
  z.object({
    type: z.literal('session-created'),
    sessionId: z.string(),
  }),
  z.object({
    type: z.literal('prompt-started'),
  }),
])

export type ExecutionEvent = z.infer<typeof ExecutionEventSchema>
