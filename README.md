# Kim

Kim is an experimental local AI service with a command-line entry point and
native windows rendered using React and WebviewJS.

The goal is to keep agent sessions in a long-running service while allowing
windows to open, close, and eventually reattach to those sessions.

## Requirements

- macOS
- Node.js and pnpm

## Setup

From the workspace root:

```zsh
pnpm install
pnpm run build
```

The build produces:

- `packages/cli/dist/` — the compiled Kim CLI and server
- `packages/web-window/dist/` — the compiled WebviewJS window host
- `packages/web/dist/` — the static React application

The CLI resolves the window host through its `@kim/web-window` dependency.
The window host resolves the web build relative to its compiled entry point.

## Run Kim

Start the server in the foreground:

```zsh
pnpm --filter @kim/cli run kim start
```

In another terminal, request a window:

```zsh
curl --unix-socket "$HOME/.kim-runtime/server.sock" \
  -i \
  -H 'Content-Type: application/json' \
  -d '{"type":"new-chat-window"}' \
  http://localhost/commands/new-chat-window
```

To request a providers window instead:

```zsh
curl --unix-socket "$HOME/.kim-runtime/server.sock" \
  -i \
  -H 'Content-Type: application/json' \
  -d '{"type":"new-providers-window"}' \
  http://localhost/commands/new-providers-window
```

A successful response means the window process was started; it does not
guarantee that the page loaded successfully. Currently, both window kinds may
show the same page.

Stop the foreground server with `Ctrl-C`.

## Development

Check the server's health:

```zsh
curl --unix-socket "$HOME/.kim-runtime/server.sock" \
  -i http://localhost/health
```

Lint and rebuild:

```zsh
pnpm run lint
pnpm run build
```

For frontend-only development, start Vite:

```zsh
pnpm dev
```

The built WebviewJS window does **not** use this server; it loads the static
build instead. A page opened directly in a browser also won't have the Kim
window host's bridge.

## Architecture

The workspace contains three packages:

- **`packages/cli`:** contains the CLI, server, and command executor. The
  server accepts local HTTP requests over a Unix-domain socket and starts
  window processes.
- **`packages/web-window`:** hosts WebviewJS windows, serves the built React
  assets, and provides a bridge between React and the server.
- **`packages/web`:** contains the React app that renders the window's
  interface.

The socket is local, but Kim does not yet provide separate authentication
between processes running as the same user.

## Current status

The server can launch windows that load the static React build. Agent session
management, chat interaction, provider configuration, and reattachment are
still in development.