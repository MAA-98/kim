import express, { type RequestHandler } from 'express'

import { apiContracts } from '@kim/shared'
import type { JsonApiHandlers } from '../../application/json-api-handlers.js'

type JsonHandlerKey = keyof JsonApiHandlers

// Preserve the existing route-specific timeout behavior.
const timeoutMessages: Partial<Record<JsonHandlerKey, string>> = {
  openWindow: 'Window creation timed out, but was not cancelled',
  createSession: 'Session creation timed out, but was not cancelled',
}

export const createJsonApiRouter = (handlers: JsonApiHandlers) => {
  const router = express.Router()

  for (const key of Object.keys(apiContracts) as
    Array<(keyof typeof apiContracts)>) {
    
    const contract = apiContracts[key]
    if (contract.kind !== 'json') continue

    /*
     * Iterating over the keys loses the type relationship between a contract
     * and its handler. JsonApiHandlers checks that relationship when the
     * handler object is constructed; the assertion stays inside this adapter.
     */
    const handler = handlers[key as JsonHandlerKey] as (request?: {
      body: unknown
    }) => Promise<unknown>

    const handle: RequestHandler = async (request, response, next) => {
      let argument: { body: unknown } | undefined

      if ('body' in contract) {
        const parsed = contract.body.safeParse(request.body)

        if (!parsed.success) {
          response.status(400).send('Invalid request body')
          return
        }

        argument = { body: parsed.data }
      }

      const timeoutMessage = timeoutMessages[key as JsonHandlerKey]
      const timeout = timeoutMessage
        ? setTimeout(() => {
            if (!response.destroyed && !response.writableEnded) {
              response.status(504).send(timeoutMessage)
            }
          }, 30_000)
        : undefined

      const clearResponseTimeout = () => clearTimeout(timeout)
      response.once('close', clearResponseTimeout)

      try {
        const result = argument ? await handler(argument) : await handler()
        const responseBody = contract.response.parse(result)

        if (response.destroyed || response.writableEnded) return

        response.status(contract.successStatus).json(responseBody)
      } catch (error) {
        if (response.destroyed || response.writableEnded) {
          console.error('Handler failed after response closed:', error)
          return
        }

        next(error)
      } finally {
        clearResponseTimeout()
        response.off('close', clearResponseTimeout)
      }
    }

    // Parse only routes whose contracts declare a body.
    const middleware: RequestHandler[] =
      'body' in contract
        ? [
            express.json({
              limit: '64kb',
              strict: false,
              type: () => true,
              inflate: false,
            }),
          ]
        : []

    switch (contract.method) {
      case 'GET':
        router.get(contract.path, ...middleware, handle)
        break
      case 'POST':
        router.post(contract.path, ...middleware, handle)
        break
    }
  }

  return router
}
