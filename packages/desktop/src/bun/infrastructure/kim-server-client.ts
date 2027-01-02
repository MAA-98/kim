import { apiContracts } from '@kim/shared'

import { createJsonApiFunction } from './create-json-api-function'

export const createKimServerClient = (socketPath: string) => ({
  createSession: createJsonApiFunction(socketPath, apiContracts.createSession),
  startPrompt: createJsonApiFunction(socketPath, apiContracts.startPrompt),
})
