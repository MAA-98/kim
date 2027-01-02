import {
  AssistantRuntimeProvider,
  ComposerPrimitive,
  MessagePrimitive,
  ThreadPrimitive,
  useLocalRuntime,
} from '@assistant-ui/react'
import type { ToolCallMessagePartComponent } from '@assistant-ui/react'
import { MarkdownTextPrimitive } from '@assistant-ui/react-markdown'
import remarkGfm from 'remark-gfm'

import type { SessionChatClient } from './domain/kim-client'
import { createSessionChatAdapter } from './session-chat-adapter'
import './ChatWindow.css'

const MarkdownText = () => <MarkdownTextPrimitive remarkPlugins={[remarkGfm]} />

const UserMessage = () => (
  <article className="chat-message chat-message-user">
    <details>
      <summary>User</summary>
      <MessagePrimitive.Content components={{ Text: MarkdownText }} />
    </details>
  </article>
)

const AssistantText = () => (
  <details>
    <summary>Assistant</summary>
    <MarkdownText />
  </details>
)

const ToolCall: ToolCallMessagePartComponent = ({
  toolName,
  args,
  result,
  status,
  isError,
}) => {
  const label =
    status.type === 'incomplete'
      ? 'Interrupted'
      : result === undefined
        ? 'Running…'
        : isError
          ? 'Failed'
          : 'Completed'

  const input = typeof args.input === 'string' ? args.input : '(No input)'

  return (
    <details className="chat-tool">
      <summary>
        {toolName} — {label}
      </summary>

      <strong>Input</strong>
      <pre>{input}</pre>

      {typeof result === 'string' && (
        <>
          <strong>Output</strong>
          <pre>{result}</pre>
        </>
      )}
    </details>
  )
}

const AssistantMessage = () => (
  <article className="chat-message chat-message-assistant">
    <MessagePrimitive.Content
      components={{
        Text: AssistantText,
        tools: { Fallback: ToolCall },
      }}
    />
  </article>
)

export const ChatWindow = ({
  sessionId,
  kimClient,
}: {
  sessionId: string
  kimClient: SessionChatClient
}) => {
  const runtime = useLocalRuntime(
    createSessionChatAdapter(sessionId, kimClient),
  )

  return (
    <AssistantRuntimeProvider runtime={runtime}>
      <ThreadPrimitive.Root className="chat">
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
