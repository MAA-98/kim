import type { IncomingMessage } from 'node:http'

type JsonBodyResult =
    | { ok: true; value: unknown }
    | { ok: false; status: 400 | 413 }

export const readJsonBody = async (
    request: IncomingMessage,
): Promise<JsonBodyResult> => {
    const maxBytes = 8 * 1024
    const chunks: Buffer[] = []
    let size = 0

    for await (const chunk of request.iterator({ destroyOnReturn: false })) {
        const bytes = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk)
        size += bytes.length

        if (size > maxBytes) {
            return { ok: false, status: 413 }
        }

        chunks.push(bytes)
    }

    try {
        const value: unknown = JSON.parse(Buffer.concat(chunks).toString('utf8'))
        return { ok: true, value }
    } catch {
        return { ok: false, status: 400 }
    }
}