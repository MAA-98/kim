import { z } from 'zod'

import { ExecutionEventSchema } from './execution-event.js'

export const ActionResponseSchema = z.object({
  effects: z.array(ExecutionEventSchema),
})

export type ActionResponse = z.infer<typeof ActionResponseSchema>
