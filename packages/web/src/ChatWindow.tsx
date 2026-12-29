import {
  AssistantRuntimeProvider,
  ComposerPrimitive,
  MessagePrimitive,
  ThreadPrimitive,
  useLocalRuntime,
} from '@assistant-ui/react'

import { createSessionChatAdapter } from './session-chat-adapter'
import './ChatWindow.css'

const UserMessage = () => (
  <article className="chat-message chat-message-user">
    <strong>You</strong>
    <MessagePrimitive.Content />
  </article>
)

const AssistantMessage = () => (
  <article className="chat-message chat-message-assistant">
    <strong>Kim</strong>
    <MessagePrimitive.Content />
  </article>
)

export const ChatWindow = ({ sessionId }: { sessionId: string }) => {
  const runtime = useLocalRuntime(createSessionChatAdapter(sessionId))

  return (
    <AssistantRuntimeProvider runtime={runtime}>
      <ThreadPrimitive.Root className="chat">
        <header className="chat-header">
          <h1>Kim</h1>
          <p>Session: {sessionId}</p>
        </header>

        <ThreadPrimitive.Viewport className="chat-messages">
          <ThreadPrimitive.Empty>
            <p className="chat-empty">Start a conversation with Kim.</p>
          </ThreadPrimitive.Empty>

          <ThreadPrimitive.Messages
            components={{ UserMessage, AssistantMessage }}
          />
        </ThreadPrimitive.Viewport>

        <ComposerPrimitive.Root className="chat-composer">
          <ComposerPrimitive.Input
            aria-label="Message"
            placeholder="Message Kim..."
            rows={3}
          />
          <ComposerPrimitive.Send>Send</ComposerPrimitive.Send>
        </ComposerPrimitive.Root>
      </ThreadPrimitive.Root>
    </AssistantRuntimeProvider>
  )
}
