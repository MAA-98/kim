/**
 * Events Kim sends to windows about session activity.
 *
 * These schemas define the shape of events crossing the server boundary;
 * they do not represent the full Pi event API. The server translates Pi
 * events into Kim events, and the window host forwards them to the webview.
 *
 * An event describes an observation, not necessarily a successful run.
 *
 * @module
 */
import { z } from 'zod'

export const SessionEventSchema = z.discriminatedUnion('type', [
  z.object({
    type: z.literal('prompt-finished'),
    sessionId: z.string(),
    runId: z.uuid(),
  }),
  z.object({
    type: z.literal('prompt-failed'),
    sessionId: z.string(),
    runId: z.uuid(),
    message: z.string(),
  }),
  z.object({
    type: z.literal('assistant-text-delta'),
    sessionId: z.string(),
    runId: z.uuid(),
    delta: z.string(),
  }),
  z.object({
    type: z.literal('assistant-message-completed'),
    sessionId: z.string(),
    runId: z.uuid(),
    text: z.string(),
    stopReason: z.string(),
  }),
  z.object({
    type: z.literal('tool-started'),
    sessionId: z.string(),
    runId: z.uuid(),
    toolCallId: z.string(),
    toolName: z.string(),
    input: z.string(),
  }),
  z.object({
    type: z.literal('tool-finished'),
    sessionId: z.string(),
    runId: z.uuid(),
    toolCallId: z.string(),
    isError: z.boolean(),
    output: z.string(),
  }),
  z.object({
    type: z.literal('session-settled'),
    sessionId: z.string(),
    runId: z.uuid(),
  }),
])

export type SessionEvent = z.infer<typeof SessionEventSchema>
