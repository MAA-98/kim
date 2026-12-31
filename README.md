# Kim

Kim is a local server exposing AI services with a command-line entry point and
native windows rendered using WebviewJS and React.

The goal is to keep Pi agent sessions in a long-running service while allowing
windows to open, close, and reattach to those sessions.

## Requirements

- macOS
- Node.js and pnpm

## Setup

From the workspace root:

```zsh
pnpm install
pnpm run build
```

In the workspace, the CLI resolves the window host via `@kim/web-window`.
The window host resolves the web build relative to its compiled entry point.

## Run Kim

Start the server in the foreground:

```zsh
pnpm --filter @kim/cli run kim start
```

In another terminal, request a window:

```zsh
curl --unix-socket "$HOME/.kim-runtime/server.sock" \
  -i -X POST http://localhost/windows
```

A successful response means the window process was started; it does not
guarantee that the page loaded successfully. In the window, use **Open new
session** to select a working directory and start chatting. Closing the
window does not close the server-owned session, but there is no way to
reattach to it from a new window yet.

Stop the foreground server with `Ctrl-C`.

## Development

Check the server's health:

```zsh
curl --unix-socket "$HOME/.kim-runtime/server.sock" \
  -i http://localhost/health
```

Lint, check dependency boundaries, and rebuild:

```zsh
pnpm run lint
pnpm run deps:check
pnpm run build
```

For frontend-only development, start Vite:

```zsh
pnpm dev
```

The built WebviewJS window does **not** use this server; it loads the static
build instead. A page opened directly in a browser also won't have the Kim
window host's bridge.

See the [architecture overview](docs/arch.md) and the
[CLI and local API reference](packages/cli/README.md).
