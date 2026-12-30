# Kim architecture

Kim is a long-running AI service, providing web UI and controls for the Pi
harness.

## Overview

```mermaid
flowchart LR
    cli(["kim start"])

    subgraph serverProcess["CLI process"]
        server["Unix socket HTTP server"]
        registry["Session registry"]
        pi["Pi"]

        server --> registry
        registry -->|"SDK"| pi
    end

    subgraph windowProcess["Window host process"]
        host["WebviewJS window host"]
    end

    page["React application<br/>(webview)"]

    cli -.->|"starts"| serverProcess
    server -.->|"spawns"| windowProcess

    host <-->|"requests and SSE"| server
    page -->|"window.kim bridge"| host
    host -->|"forwards events"| page
```

The server and each window run in separate processes.

`kim start` starts the server in the CLI process. The server listens for HTTP
requests on the Unix-domain socket at `~/.kim-runtime/server.sock`.

The server creates window-host processes on request. Each window host loads the
React application and bridges selected operations between the webview and the
server.

The socket directory provides a local filesystem boundary. The server does not
authenticate or authorize individual client processes.









## Window architecture

Each window is a separate Node process hosting one WebviewJS window.
The process has two roles:

- Load the built React application into the webview.
- Provide selected native operations to the application through a bridge.

### Window's Node process:

```text
┌──────────────────────────────────────────────────────────────┐
│                                                              │
│  React application ── app: requests ──> static asset handler │
│         │                                    │               │
│         │ bridge calls                       v               │
│         v                              packages/web/dist     │
│  Window host                                                 │
│         │                                                    │
└─────────┼────────────────────────────────────────────────────┘
          │ HTTP over Unix-domain socket
          v
      Kim server
```

The React application runs inside the webview. The asset handler and bridge
run in the window's Node process. The window host, not React, makes the
current HTTP request to the server socket.

### Startup

1. The server spawns the window process, passing the server socket path and
   requested window kind.
2. The window process creates a native window.
3. It resolves the web build relative to its compiled entry point and
   registers an `app:` protocol handler for those assets.
4. It creates a webview loading `app://localhost/index.html` and exposes the
   bridge.
5. It runs the WebviewJS application.

The executor reports success when the child process starts, not when the page
finishes loading. Errors after process startup are therefore not reported as
window-command failures.

The executor passes a window kind, but the current window host does not use
it. Chat and providers commands can currently open the same page.

### Asset loading

The `app:` protocol handler reads files from `../packages/web/dist`. It accepts
`GET` requests for `app://localhost`, maps `/` to `index.html`, checks that
resolved paths are inside the asset directory, and supplies content types.

### Window <-> Server Bridge

The host currently exposes two operations to page code:

- `status`: reports that the window process is available.
- `serverHealth`: requests `/health` from the server over the Unix socket.

The health request has a timeout. Bridge availability and server health are
separate: a working bridge does not necessarily mean the server is running.

The webview restricts navigation to `app://localhost` and rejects new-window
requests. This helps limit which pages can access the bridge. Any script
running in the application page should still be treated as having access to
the bridge's capabilities.

### Ownership

The window owns presentation and window-local UI state. It is not intended to
own long-running agent sessions. The server is intended to own those sessions
so that a window can close and another can later reattach.

Reattachment and session ownership are design goals; they are not implemented
yet.
