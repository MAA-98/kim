import { request, type ClientRequest } from 'node:http'
import { SessionEventSchema, type SessionEvent } from '@kim/shared'

type Dependencies = {
  socketPath: string
  onSessionEvent: (event: SessionEvent) => void
  onSessionStreamClosed: () => void
}

export const createSessionEventStream = ({
  socketPath,
  onSessionEvent,
  onSessionStreamClosed,
}: Dependencies) => {
  let closed = false
  
  let sessionEvents:
    { request: ClientRequest; ready: Promise<boolean> } | undefined
  
  const startSessionEvents = (): Promise<boolean> => {
    if (closed) {
      return Promise.reject(new Error('Session event stream is closed'))
    }
    if (sessionEvents) return sessionEvents.ready

    const req = request({ socketPath, path: '/events', method: 'GET' })

    const ready = new Promise<boolean>((resolve, reject) => {
      let connected = false
      let finished = false
      let buffer = ''

      const finish = (error: Error): void => {
        if (finished) return
        finished = true

        if (sessionEvents?.request === req) sessionEvents = undefined
        req.destroy()

        if (!connected) {
          reject(error)
        } else if (!closed) {
          onSessionStreamClosed()
        }
      }

      req.once('error', finish)
      req.once('response', (response) => {
        if (response.statusCode !== 200) {
          finish(new Error(`Event stream returned HTTP ${response.statusCode}`))
          return
        }

        response.setEncoding('utf8')
        response.on('error', finish)
        response.on('end', () => finish(new Error('Event stream ended')))
        response.on('close', () => finish(new Error('Event stream closed')))

        response.on('data', (chunk: string) => {
          try {
            buffer += chunk

            // Kim currently emits one JSON data line per SSE frame.
            let boundary = buffer.indexOf('\n\n')
            while (boundary !== -1) {
              const frame = buffer.slice(0, boundary)
              buffer = buffer.slice(boundary + 2)

              if (frame.startsWith('data: ')) {
                const event = SessionEventSchema.parse(
                  JSON.parse(frame.slice('data: '.length)),
                )
                onSessionEvent(event)
              }

              boundary = buffer.indexOf('\n\n')
            }

            if (buffer.length > 1_000_000) {
              throw new Error('Event stream frame exceeded size limit')
            }
          } catch (error) {
            finish(error instanceof Error ? error : new Error(String(error)))
          }
        })

        connected = true
        resolve(true)
      })
    })

    sessionEvents = { request: req, ready }
    req.end()
    return ready
  }
  
  return {
    startSessionEvents,
    close: () => {
      closed = true
      sessionEvents?.request.destroy(new Error('Session event stream closed'))
    },
  }
}
