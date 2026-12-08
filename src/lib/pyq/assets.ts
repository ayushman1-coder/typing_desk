import { access, constants } from 'node:fs/promises'
import path from 'node:path'

const DEFAULT_ROOT = '/opt/cursor/artifacts/jee-acadxl'

export function getJeeDataRoot(): string {
  return process.env.JEE_DATA_ROOT?.trim() || DEFAULT_ROOT
}

/**
 * Resolve a relative asset path under JEE_DATA_ROOT with path-traversal protection.
 * API paths look like `chapters/...`; DB paths look like `assets/chapters/...`.
 */
export async function resolveAssetFile(
  relPath: string,
): Promise<{ absolutePath: string; contentType: string } | null> {
  const cleaned = String(relPath || '')
    .replace(/^\/+/, '')
    .replace(/\\/g, '/')
  if (!cleaned || cleaned.includes('\0')) return null
  if (cleaned.split('/').some((p) => p === '..')) return null

  const root = path.resolve(getJeeDataRoot())
  const candidates = cleaned.startsWith('assets/')
    ? [cleaned]
    : [`assets/${cleaned}`, cleaned]

  for (const candidate of candidates) {
    const absolute = path.resolve(root, candidate)
    if (!(absolute === root || absolute.startsWith(root + path.sep))) {
      continue
    }
    try {
      await access(absolute, constants.R_OK)
      return { absolutePath: absolute, contentType: contentTypeFor(absolute) }
    } catch {
      /* try next */
    }
  }
  return null
}

function contentTypeFor(filePath: string): string {
  const ext = path.extname(filePath).toLowerCase()
  switch (ext) {
    case '.png':
      return 'image/png'
    case '.jpg':
    case '.jpeg':
      return 'image/jpeg'
    case '.gif':
      return 'image/gif'
    case '.webp':
      return 'image/webp'
    case '.svg':
      return 'image/svg+xml'
    default:
      return 'application/octet-stream'
  }
}
