# Kim architecture

Kim is a long-running AI service with an Electrobun desktop app providing
controls and a React UI for the Pi harness.

## Overview

```mermaid
flowchart LR
    cli(["kim start"])

    subgraph serverProcess["Server process"]
        server["Unix socket HTTP server"]
        registry["Session registry"]
        pi["Pi"]

        server --> registry
        registry -->|"SDK"| pi
    end

    subgraph desktop["Electrobun desktop app"]
        host["Bun main process"]
        page["React application<br/>(webview)"]

        page <-->|"Electrobun RPC"| host
    end

    cli -.->|"starts"| server
    host -.->|"starts if needed"| server
    host <-->|"HTTP requests and SSE"| server
```

`kim start` starts the server in the CLI process. The Electrobun app can also
start the server as a detached process, or connect to a server that is
already running.

The server listens for HTTP requests on the Unix-domain socket at
`~/.kim-runtime/server.sock`. Access depends on the socket and directory
permissions; the server does not authenticate or authorize individual client
processes.

## Desktop architecture

The desktop app has two main parts:

- The **Bun main process** creates the native window and menu-bar item,
  manages server startup, and connects to the server.
- The **React application** runs in the webview and communicates with the main
  process through Electrobun RPC.

The React application does not access the Unix socket directly. The desktop
main process makes HTTP requests to the server and forwards session events to
React.

### Startup

1. The desktop app creates its menu-bar item and checks the server's health.
2. If a server responds, the app uses it. Otherwise, it starts the Node CLI as
   a detached process and waits for a successful health check.
3. The app creates the window and loads the built React application.
4. Server-dependent RPC operations wait for the startup check to complete.

The menu reports **startup status**. It is not yet a continuous indication
of server health.

The server can outlive the desktop app. Detached startup does not provide
automatic restart after a crash or a system restart.

### Asset loading

The React application is built in `packages/web/dist/` and staged in
`packages/desktop/web-dist/`. Electrobun copies the staged files into the app,
and the window loads them through `views://mainview/index.html`.

The desktop window loads this static build, not the Vite development server.
A page opened directly in a browser does not have the Electrobun connection
needed for desktop operations.

### React-to-desktop communication

React uses Electrobun RPC to request operations from the desktop main process:

- Choose a working directory using a native dialog.
- Create a session.
- Generate a run ID.
- Start a prompt.
- Start the session-event stream.

Session creation and prompt requests are forwarded to the server over HTTP.
Generating a run ID and choosing a directory are handled by the desktop app.

The main process subscribes to the server's `/events` stream, validates
received events, and forwards them to React as RPC messages. The chat adapter
filters events by session and run IDs. This is a live stream; missed events
cannot be replayed. See the [local API reference](../packages/cli/README.md).

The window is configured with navigation rules intended to limit navigation to
the bundled view. Those rules should be verified in the packaged app. Any
script running in the application page should be treated as having access to
the RPC capabilities exposed to it.

## Ownership and lifetime

The server owns Pi sessions in an in-memory registry and allows one active
prompt per session. Closing the window closes its event-stream connection,
but does not dispose of server-owned sessions or stop the server.

The React application owns presentation state, including the currently
selected session ID. There is no session picker, transcript reload, or event
replay yet, so reopening the app cannot reattach to an existing session.
Reattaching after a server restart is a separate goal from reattaching after
closing the app.