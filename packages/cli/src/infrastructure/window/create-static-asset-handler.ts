import { readFile, realpath } from 'node:fs/promises'
import { extname, isAbsolute, relative, resolve, sep } from 'node:path'

const mimeTypes: Record<string, string> = {
    '.html': 'text/html; charset=utf-8',
    '.js': 'application/javascript; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.json': 'application/json; charset=utf-8',
    '.svg': 'image/svg+xml',
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.webp': 'image/webp',
    '.ico': 'image/x-icon',
    '.woff': 'font/woff',
    '.woff2': 'font/woff2',
}

export const createStaticAssetHandler = (assetsDirectory: string) =>
    async (request: Request): Promise<Response> => {
        if (request.method !== 'GET') {
            return new Response('Method not allowed', { status: 405 })
        }

        let pathname: string

        try {
            const url = new URL(request.url)

            if (
                url.protocol !== 'app:' ||
                url.host !== 'localhost' ||
                url.username ||
                url.password
            ) {
                return new Response('Forbidden', { status: 403 })
            }

            pathname = decodeURIComponent(url.pathname)
        } catch {
            return new Response('Bad request', { status: 400 })
        }

        if (pathname.includes('\0') || pathname.includes('\\')) {
            return new Response('Bad request', { status: 400 })
        }

        if (pathname === '/') pathname = '/index.html'

        const isInsideAssets = (filePath: string) => {
            const fromAssets = relative(assetsDirectory, filePath)

            return (
                fromAssets !== '' &&
                fromAssets !== '..' &&
                !fromAssets.startsWith(`..${sep}`) &&
                !isAbsolute(fromAssets)
            )
        }

        const filePath = resolve(assetsDirectory, `.${pathname}`)

        if (!isInsideAssets(filePath)) {
            return new Response('Forbidden', { status: 403 })
        }

        try {
            // Also check the resolved path so a symlink cannot escape the asset directory.
            const resolvedFilePath = await realpath(filePath)

            if (!isInsideAssets(resolvedFilePath)) {
                return new Response('Forbidden', { status: 403 })
            }

            const content = await readFile(resolvedFilePath)

            return new Response(new Uint8Array(content), {
                headers: {
                    'Content-Type': mimeTypes[extname(resolvedFilePath)] ?? 'application/octet-stream',
                    'X-Content-Type-Options': 'nosniff',
                },
            })
        } catch (error) {
            if (
                error instanceof Error &&
                'code' in error &&
                (error.code === 'ENOENT' || error.code === 'ENOTDIR')
            ) {
                return new Response('Not found', { status: 404 })
            }

            console.error('Could not read application asset:', error)
            return new Response('Could not read application asset', { status: 500 })
        }
    }