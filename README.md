# Kim

Kim is a local AI service with a command-line entry point and a desktop app
built with Electrobun and React.

Pi agent sessions live in the long-running server rather than in the desktop
window. Closing the app does not stop the server, although reattaching to an
existing session is not yet available in the UI.

## Requirements

- macOS
- Node.js and pnpm
- Hutch, available as `hutch` on your `PATH`

## Setup

From the workspace root:

```zsh
pnpm install
(cd packages/desktop && hutch electrobun prepare)
pnpm run build
```

Stage the React build for Electrobun:

```zsh
rm -rf packages/desktop/web-dist
ditto packages/web/dist packages/desktop/web-dist
```

## Run Kim

From the workspace root, configure the development paths and start the desktop
app:

```zsh
export KIM_NODE="$(node -p 'process.execPath')"
export KIM_CLI="$PWD/packages/cli/dist/index.js"
export KIM_PROJECT_DIRECTORY="$PWD"

cd packages/desktop
hutch run start
```

The app connects to a healthy Kim server if one is already running. Otherwise,
it starts the server in the background. Server output is written to
`~/.kim-server.log`.

In the app, use **Open new session** to select a working directory and start
chatting. Closing the app leaves the server running. There is not yet a UI for
reattaching to a session or stopping the server.

### Start the server separately

You can also start the server in the foreground from the workspace root:

```zsh
pnpm --filter @kim/cli run kim start
```

The desktop app will connect to it. Stop a foreground server with `Ctrl-C`;
stopping the server also ends its in-memory sessions.

### Check server health

```zsh
curl --unix-socket "$HOME/.kim-runtime/server.sock" \
  -i http://localhost/health
```

## Development

Lint, check dependency boundaries, and rebuild:

```zsh
pnpm run lint
pnpm run deps:check
pnpm run build
```

After changing the React app, rebuild and stage it again from the workspace
root, then restart the desktop app:

```zsh
pnpm --filter @kim/web run build
rm -rf packages/desktop/web-dist
ditto packages/web/dist packages/desktop/web-dist
```

For frontend-only development, start Vite:

```zsh
pnpm dev
```

The Electrobun window loads the staged static build, not the Vite development
server. A page opened directly in a browser does not have the Electrobun
connection needed for Kim's desktop operations.

See the [architecture overview](docs/arch.md) and the
[CLI and local API reference](packages/cli/README.md).