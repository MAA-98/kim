import { homedir } from 'node:os'
import { join } from 'node:path'

export const socketPath = join(homedir(), '.kim-runtime', 'server.sock')
