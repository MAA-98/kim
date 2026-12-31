# CLI

`pnpm --filter @kim/cli run kim start` starts the foreground server from a
built workspace. See the [root README](../../README.md) for setup and a window
smoke check.

## Local HTTP API

Use `curl --unix-socket "$HOME/.kim-runtime/server.sock"` with the methods and
paths below. The socket is local, but the server does not authenticate
individual clients running as the same user.

| Method and path  | Success | Purpose                                                                  |
| ---------------- | ------- | ------------------------------------------------------------------------ |
| `GET /health`    | `200`   | Check that the HTTP server responds.                                     |
| `POST /windows`  | `200`   | Start a window process. Does not wait for the page to load.              |
| `POST /sessions` | `201`   | Create a Pi session from a JSON `workingDirectory`; returns `sessionId`. |
| `POST /prompts`  | `202`   | Accept a prompt with JSON `sessionId`, `runId` (UUID), and `text`.       |
| `GET /events`    | `200`   | Stream live session events using server-sent events (SSE).               |

The [shared API contracts](../shared/src/api/contracts.ts) define the request
and success-response schemas. For streaming chat, connect to `/events` before
submitting a prompt and match events by `sessionId` and `runId`. The stream
broadcasts live events; it does not replay missed events.
