import { createAgentSession } from '@earendil-works/pi-coding-agent'
import type { SessionEvent } from '@kim/shared'

type Session = Awaited<ReturnType<typeof createAgentSession>>['session']

const maxToolDetailLength = 2_000

const limitToolDetail = (text: string): string =>
  text.length > maxToolDetailLength
    ? `${text.slice(0, maxToolDetailLength)}\n… (truncated)`
    : text

const formatToolInput = (input: unknown): string => {
  try {
    return limitToolDetail(JSON.stringify(input, null, 2) ?? '(No input)')
  } catch {
    return '(Could not display input)'
  }
}

const formatToolOutput = (result: unknown): string => {
  if (
    typeof result !== 'object' ||
    result === null ||
    !('content' in result) ||
    !Array.isArray(result.content)
  ) {
    return '(No displayable output)'
  }

  const text = result.content
    .map((part: unknown) => {
      if (
        typeof part === 'object' &&
        part !== null &&
        'type' in part &&
        part.type === 'text' &&
        'text' in part &&
        typeof part.text === 'string'
      ) {
        return part.text
      }

      return '(Non-text output omitted)'
    })
    .join('\n')

  return limitToolDetail(text || '(No output)')
}

export const createSessionRegistry = (
  publish: (event: SessionEvent) => void,
) => {
  const sessions = new Map<
    string,
    {
      session: Session
      unsubscribe: () => void
    }
  >()
  const activeRuns = new Map<string, string>()
  let closed = false

  const createSession = async (workingDirectory: string): Promise<string> => {
    if (closed) throw new Error('Session registry is closed')

    const { session } = await createAgentSession({ cwd: workingDirectory })

    // Shutdown may have happened while the session was being created.
    if (closed) {
      session.dispose()
      throw new Error('Session registry is closed')
    }

    const sessionId = session.sessionId

    if (sessions.has(sessionId)) {
      session.dispose()
      throw new Error(`Session of same ID already exists: ${sessionId}`)
    }

    let unsubscribe: () => void

    try {
      unsubscribe = session.subscribe((event) => {
        try {
          const runId = activeRuns.get(sessionId)
          if (!runId) return

          if (
            event.type === 'message_update' &&
            event.assistantMessageEvent.type === 'text_delta'
          ) {
            publish({
              type: 'assistant-text-delta',
              sessionId,
              runId,
              delta: event.assistantMessageEvent.delta,
            })
          } else if (event.type === 'agent_settled') {
            publish({ type: 'session-settled', sessionId, runId })
          } else if (
            event.type === 'message_end' &&
            event.message.role === 'assistant'
          ) {
            publish({
              type: 'assistant-message-completed',
              sessionId,
              runId,
              text: event.message.content
                .filter((part) => part.type === 'text')
                .map((part) => part.text)
                .join(''),
              stopReason: event.message.stopReason,
            })
          } else if (event.type === 'tool_execution_start') {
            publish({
              type: 'tool-started',
              sessionId,
              runId,
              toolCallId: event.toolCallId,
              toolName: event.toolName,
              input: formatToolInput(event.args),
            })
          } else if (event.type === 'tool_execution_end') {
            publish({
              type: 'tool-finished',
              sessionId,
              runId,
              toolCallId: event.toolCallId,
              isError: event.isError,
              output: formatToolOutput(event.result),
            })
          }
        } catch (error) {
          // A failed event delivery must not interrupt the Pi session.
          console.error('Could not publish session event:', error)
        }
      })
    } catch (error) {
      session.dispose()
      throw error
    }

    sessions.set(sessionId, { session, unsubscribe })

    return sessionId
  }

  const getSession = (sessionId: string): Session | undefined =>
    sessions.get(sessionId)?.session

  const closeSession = (sessionId: string): void => {
    const entry = sessions.get(sessionId)
    if (!entry) return

    sessions.delete(sessionId)
    entry.unsubscribe()
    entry.session.dispose()
  }

  const dispose = (): void => {
    closed = true
    for (const sessionId of sessions.keys()) closeSession(sessionId)
  }

  const startPrompt = (
    sessionId: string,
    runId: string,
    text: string,
  ): void => {
    if (closed) throw new Error('Session registry is closed')

    const session = sessions.get(sessionId)?.session
    if (!session) throw new Error(`Session not found: ${sessionId}`)
    if (activeRuns.has(sessionId)) {
      throw new Error(`Session already has an active prompt: ${sessionId}`)
    }
    if (!text.trim()) throw new Error('Prompt must not be empty')

    // Reserve the session synchronously, before the async prompt starts.
    activeRuns.set(sessionId, runId)

    const finish = (error?: unknown): void => {
      if (activeRuns.get(sessionId) === runId) {
        activeRuns.delete(sessionId)
      }

      try {
        if (error === undefined) {
          publish({ type: 'prompt-finished', sessionId, runId })
        } else {
          console.error('Session prompt failed:', error)
          publish({
            type: 'prompt-failed',
            sessionId,
            runId,
            message: 'The prompt could not be completed.',
          })
        }
      } catch (publishError) {
        console.error('Could not publish prompt result:', publishError)
      }
    }

    void Promise.resolve()
      .then(() => session.prompt(text))
      .then(() => session.waitForIdle())
      .then(
        () => finish(),
        (error: unknown) => {
          finish(error ?? new Error('Prompt rejected'))
        },
      )
  }

  return { createSession, getSession, closeSession, dispose, startPrompt }
}
