# Kim

Kim is an experimental local AI service with a command-line entry point and
native windows rendered using React and WebviewJS.

The goal is to keep agent sessions in a long-running service while allowing
windows to open, close, and eventually reattach to those sessions.

## Requirements

- macOS
- Node.js and pnpm
- Installed project dependencies

## Setup

From the workspace root:

```zsh
pnpm install
pnpm run build
```

The build produces:

- `packages/cli/dist/` — the compiled Kim server and window host
- `dist/` — the static React application

The window host currently expects the web build at that workspace-relative
location.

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

- **CLI:** starts the Kim server.
- **Server:** accepts local HTTP requests over a Unix-domain socket.
- **Command executor:** handles commands such as opening a window.
- **Window host:** launches a WebviewJS window, serves the built React assets,
  and provides a bridge between React and the server.
- **React app:** renders the window's interface.

The socket is local, but Kim does not yet provide separate authentication
between processes running as the same user.

## Current status

The server can launch windows that load the static React build. Agent session
management, chat interaction, provider configuration, and reattachment are
still in development.
