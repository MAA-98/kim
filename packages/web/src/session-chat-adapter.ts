import type { ChatModelAdapter } from '@assistant-ui/react'
import { SessionEventSchema, type SessionEvent } from '@kim/shared'

type QueueItem =
  | SessionEvent
  | { type: 'action-accepted' }
  | { type: 'local-error'; message: string }

export const createSessionChatAdapter = (
  sessionId: string,
): ChatModelAdapter => ({
  async *run({ messages, abortSignal }) {
    const bridge = window.kim
    if (!bridge) throw new Error('The Kim window bridge is not available.')

    const message = messages[messages.length - 1]
    if (!message || message.role !== 'user') {
      throw new Error('Expected a user message.')
    }

    const text = message.content
      .filter((part) => part.type === 'text')
      .map((part) => part.text)
      .join('')

    if (!text.trim()) throw new Error('Prompt must not be empty.')

    const runId = await bridge.newRunId()
    const queue: QueueItem[] = []
    let wake: (() => void) | undefined
    let streamClosed = false

    const push = (item: QueueItem): void => {
      queue.push(item)
      wake?.()
      wake = undefined
    }

    const next = async (): Promise<QueueItem> => {
      while (queue.length === 0) {
        await new Promise<void>((resolve) => {
          wake = resolve
        })
      }

      return queue.shift()!
    }

    const onSessionEvent = (event: Event): void => {
      const parsed = SessionEventSchema.safeParse(
        (event as CustomEvent<unknown>).detail,
      )

      if (
        parsed.success &&
        parsed.data.sessionId === sessionId &&
        parsed.data.runId === runId
      ) {
        push(parsed.data)
      }
    }

    const onStreamClosed = (): void => {
      streamClosed = true
      push({
        type: 'local-error',
        message: 'The session event stream disconnected.',
      })
    }

    const onAbort = (): void => {
      push({ type: 'local-error', message: 'Chat display was interrupted.' })
    }

    window.addEventListener('kim:session-event', onSessionEvent)
    window.addEventListener('kim:session-stream-closed', onStreamClosed)
    abortSignal.addEventListener('abort', onAbort)

    try {
      if (abortSignal.aborted) throw new Error('Chat display was interrupted.')

      await bridge.startSessionEvents()

      if (abortSignal.aborted) throw new Error('Chat display was interrupted.')
      if (streamClosed)
        throw new Error('The session event stream disconnected.')

      // Events may arrive before this action's response.
      void bridge
        .sendAction({ type: 'start-prompt', sessionId, runId, text })
        .then(
          (response) => {
            if (
              response.effects.some(
                (effect) => effect.type === 'prompt-started',
              )
            ) {
              push({ type: 'action-accepted' })
            } else {
              push({
                type: 'local-error',
                message: 'The server did not start the prompt.',
              })
            }
          },
          (error: unknown) => {
            push({
              type: 'local-error',
              message:
                error instanceof Error
                  ? error.message
                  : 'Prompt request failed.',
            })
          },
        )

      let accepted = false
      let finished = false
      let completedText = ''
      let currentText = ''
      let lastStopReason: string | undefined

      const displayText = () =>
        [completedText, currentText].filter(Boolean).join('\n\n')

      while (!accepted || !finished) {
        const item = await next()

        switch (item.type) {
          case 'action-accepted':
            accepted = true
            break

          case 'assistant-text-delta':
            currentText += item.delta
            yield { content: [{ type: 'text', text: displayText() }] }
            break

          case 'assistant-message-completed':
            lastStopReason = item.stopReason
            currentText = ''

            // A failed attempt may be followed by an automatic retry.
            if (item.stopReason !== 'error' && item.stopReason !== 'aborted') {
              completedText = [completedText, item.text]
                .filter(Boolean)
                .join('\n\n')
            }

            yield { content: [{ type: 'text', text: displayText() }] }
            break

          case 'prompt-finished':
            finished = true
            break

          case 'prompt-failed':
          case 'local-error':
            throw new Error(item.message)

          case 'session-settled':
            break
        }
      }

      if (!lastStopReason) {
        throw new Error('The prompt produced no assistant message.')
      }
      if (lastStopReason === 'error' || lastStopReason === 'aborted') {
        throw new Error('The assistant could not complete its response.')
      }
    } finally {
      window.removeEventListener('kim:session-event', onSessionEvent)
      window.removeEventListener('kim:session-stream-closed', onStreamClosed)
      abortSignal.removeEventListener('abort', onAbort)
    }
  },
})
