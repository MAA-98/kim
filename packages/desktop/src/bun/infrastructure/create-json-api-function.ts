import { request } from 'node:http'

import type { JsonApiContract, JsonApiFunction } from '@kim/shared'

export const createJsonApiFunction = <Contract extends JsonApiContract>(
  socketPath: string,
  contract: Contract,
): JsonApiFunction<Contract> => {
  const call = (body?: unknown): Promise<unknown> =>
    new Promise((resolve, reject) => {
      const payload = 'body' in contract ? JSON.stringify(body) : undefined

      if ('body' in contract && payload === undefined) {
        reject(new Error('Request body cannot be serialized'))
        return
      }

      const req = request(
        {
          socketPath,
          path: contract.path,
          method: contract.method,
          headers:
            payload === undefined
              ? undefined
              : {
                  'Content-Type': 'application/json',
                  'Content-Length': Buffer.byteLength(payload),
                },
          signal: AbortSignal.timeout(35_000),
        },
        (response) => {
          response.on('error', reject)

          if (response.statusCode !== contract.successStatus) {
            response.resume()
            reject(new Error(`Kim server returned HTTP ${response.statusCode}`))
            return
          }

          let responseBody = ''
          let size = 0
          response.setEncoding('utf8')

          response.on('data', (chunk: string) => {
            size += Buffer.byteLength(chunk)

            if (size > 1_000_000) {
              reject(new Error('Kim server response was too large'))
              response.destroy()
              return
            }

            responseBody += chunk
          })

          response.on('close', () => {
            if (!response.complete) {
              reject(new Error('Kim server response closed prematurely'))
            }
          })

          response.on('end', () => {
            try {
              resolve(contract.response.parse(JSON.parse(responseBody)))
            } catch (error) {
              reject(error)
            }
          })
        },
      )

      req.on('error', reject)
      req.end(payload)
    })

  // The contract determines whether the public function requires a body.
  return call as JsonApiFunction<Contract>
}
