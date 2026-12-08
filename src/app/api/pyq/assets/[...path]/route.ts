import { createReadStream } from 'node:fs'
import { stat } from 'node:fs/promises'
import { Readable } from 'node:stream'
import { resolveAssetFile } from '../../../../../lib/pyq/assets'

export const dynamic = 'force-dynamic'

export async function GET(
  _request: Request,
  context: { params: Promise<{ path: string[] }> },
) {
  const { path: parts } = await context.params
  const rel = (parts || []).join('/')
  const resolved = await resolveAssetFile(rel)
  if (!resolved) {
    return new Response('Not found', { status: 404 })
  }
  try {
    const info = await stat(resolved.absolutePath)
    const nodeStream = createReadStream(resolved.absolutePath)
    const webStream = Readable.toWeb(nodeStream) as ReadableStream
    return new Response(webStream, {
      status: 200,
      headers: {
        'content-type': resolved.contentType,
        'content-length': String(info.size),
        'cache-control': 'public, max-age=31536000, immutable',
      },
    })
  } catch {
    return new Response('Not found', { status: 404 })
  }
}
