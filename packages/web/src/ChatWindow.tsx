import {
  AssistantRuntimeProvider,
  ComposerPrimitive,
  MessagePrimitive,
  ThreadPrimitive,
  useLocalRuntime,
  type ChatModelAdapter,
} from '@assistant-ui/react'

import './ChatWindow.css'

// Temporary adapter: replace with a Kim session adapter when the server
// supports chat. This does not send messages to the server.
const model: ChatModelAdapter = {
  async run() {
    return {
      content: [
        {
          type: 'text',
          text: 'Chat is not connected to an agent yet.',
        },
      ],
    }
  },
}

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

export const ChatWindow = () => {
  const runtime = useLocalRuntime(model)

  return (
    <AssistantRuntimeProvider runtime={runtime}>
      <ThreadPrimitive.Root className="chat">
        <header className="chat-header">
          <h1>Kim</h1>
          <p>Local chat preview</p>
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
