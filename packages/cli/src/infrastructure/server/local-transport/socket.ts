/**
 * Kim uses HTTP over a Unix-domain socket rather than a loopback TCP port.
 *
 * Kim only needs local clients. A socket lets the server use filesystem
 * permissions to limit which users can connect, without exposing a TCP
 * listener that other local processes or browser pages can address.
 * HTTP is retained for its familiar request/response model.
 *
 * The server prepares the socket directory; local clients use the same path
 * to connect. The intended client is the window's Node host, which exposes
 * specific operations to React rather than exposing the socket directly.
 *
 * This boundary assumes the home directory is trusted. It does not
 * authenticate individual applications or protect against other processes
 * running as the same user.
 *
 * @module
 */
/*
TODO Later: A previous server left server.sock behind, causing EADDRINUSE
even though no server was listening. We need to improve handling for this
case.
```
~/dev/kim ❯ ./packages/cli/dist/index.js start
Kim server failed: listen EADDRINUSE: address already in use /Users/marek/.kim-runtime/server.sock
~/dev/kim ❯ curl --max-time 2 --unix-socket "$HOME/.kim-runtime/server.sock" \
  -i http://localhost/health
curl: (7) Failed to connect to localhost port 80 after 0 ms: Couldn't connect to server
~/dev/kim ❯ lsof -nU | grep -F "$HOME/.kim-runtime/server.sock"
ls -l "$HOME/.kim-runtime/server.sock"
srwxr-xr-x@ 1 marek  staff  0 Dec 21 13:46 /Users/marek/.kim-runtime/server.sock
~/dev/kim ❯ rm "$HOME/.kim-runtime/server.sock"
./packages/cli/dist/index.js start
Kim server listening on Unix socket: /Users/marek/.kim-runtime/server.sock
```
 */

import { execFileSync } from 'node:child_process'
import { lstatSync, mkdirSync } from 'node:fs'
import { dirname, isAbsolute } from 'node:path'

/**
 * Prepares Kim's private runtime directory before the server listens.
 *
 * The caller must supply a socket path inside a dedicated directory managed
 * exclusively by Kim. On macOS, creates the directory if necessary, checks
 * its owner and mode, removes its ACL, and checks that the socket path fits
 * the platform limit. The directory is exclusively managed by Kim; its ACL
 * is removed on every call.
 *
 * This does not create, remove, or listen on the socket. In particular, it
 * does not remove a socket left by a previous server.
 *
 * @param socketPath - Absolute path the server will listen on.
 * @throws If the platform is unsupported, the directory is unsafe, the path
 * is too long, or a filesystem or ACL operation fails.
 */
export function prepareKimSocketDirectory(socketPath: string) {
  if (process.platform !== 'darwin' || !process.geteuid) {
    throw new Error('Kim local transport currently requires macOS')
  }

  if (!isAbsolute(socketPath)) {
    throw new Error(`Kim socket path must be absolute: ${socketPath}`)
  }

  if (Buffer.byteLength(socketPath) > 103) {
    throw new Error(`Kim socket path is too long for macOS: ${socketPath}`)
  }

  const runtimeDirectory = dirname(socketPath)

  // Create with owner-only access. Existing permissions are unchanged;
  // it does not overwrite if directory already exists. Newly created
  // permissions can also be restricted by the process umask.
  mkdirSync(runtimeDirectory, { recursive: true, mode: 0o700 })

  // Get directory status without following a symbolic link.
  const info = lstatSync(runtimeDirectory)

  if (!info.isDirectory()) {
    throw new Error(
      `Kim runtime path must be a directory, not a file or symbolic link: ${runtimeDirectory}`,
    )
  }

  // The directory owner's user ID has to be that of the current Node process.
  if (info.uid !== process.geteuid()) {
    throw new Error(
      `Kim runtime directory owner UID is not that of the Node process: ${runtimeDirectory}`,
    )
  }

  // Existing permissions, or the process umask, can still result in a different mode.
  const mode = info.mode & 0o7777
  if (mode !== 0o700) {
    const actualMode = mode.toString(8).padStart(4, '0')

    throw new Error(
      `Kim runtime directory has mode ${actualMode}; expected 0700: ${runtimeDirectory}. ` +
        'Inspect it before making changes.',
    )
  }

  // An inherited ACL can grant access even when the mode is 0700. This directory is exclusively managed by Kim. This
  // removes any ACL of runtime directory, but not of its parents. Fail startup if its ACL cannot be removed.
  execFileSync('/bin/chmod', ['-N', runtimeDirectory])
}
