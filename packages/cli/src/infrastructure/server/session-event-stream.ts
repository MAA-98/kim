import type { ServerResponse } from 'node:http'
import type { SessionEvent } from '@kim/shared'

// TODO: Move to Express
export const createSessionEventStream = () => {
  const clients = new Set<ServerResponse>()
  let closed = false

  const connect = (response: ServerResponse): void => {
    if (closed) {
      response.writeHead(503)
      response.end('Server is shutting down')
      return
    }

    response.writeHead(200, {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
    })

    clients.add(response)

    const removeClient = () => clients.delete(response)
    response.once('close', removeClient)
    response.once('error', removeClient)

    // Send headers immediately, even before the first session event.
    if (!response.write(': connected\n\n')) {
      response.destroy()
    }
  }

  const publish = (event: SessionEvent): void => {
    const frame = `data: ${JSON.stringify(event)}\n\n`

    for (const response of clients) {
      // Disconnect a slow client instead of buffering without limit.
      if (!response.write(frame)) {
        response.destroy()
      }
    }
  }

  const close = (): void => {
    closed = true

    for (const response of clients) {
      response.end()
    }

    clients.clear()
  }

  return { connect, publish, close }
}
