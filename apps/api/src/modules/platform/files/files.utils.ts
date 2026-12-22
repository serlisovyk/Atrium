import { fileTypeFromBuffer } from 'file-type'
import sharp from 'sharp'
import {
  IMAGE_MIME_TYPES,
  TEXT_MIME_TYPES,
  type FilePurpose,
  type FileRecord,
} from '@atrium/shared'
import { toAccountKey, toWorkspaceKey } from '@common/storage'
import {
  IMAGE_PIXELS_MAX,
  IMAGE_RESIZE,
  MIME_PARAMETERS_PATTERN,
} from './files.constants'
import type { FileRow } from './files.types'

export function isImageMime(mime: string): boolean {
  return IMAGE_MIME_TYPES.some((imageMime) => imageMime === mime)
}

export async function matchesDeclaredType(
  head: Uint8Array,
  mime: string,
): Promise<boolean> {
  if (TEXT_MIME_TYPES.some((textMime) => textMime === mime)) {
    return !head.includes(0)
  }

  const detected = await detectMime(head)

  return detected === mime
}

export async function reencodeImage(
  bytes: Uint8Array,
  purpose: FilePurpose,
): Promise<Buffer | null> {
  const image = sharp(bytes, {
    limitInputPixels: IMAGE_PIXELS_MAX,
    failOn: 'error',
  })

  try {
    return await image.autoOrient().resize(IMAGE_RESIZE[purpose]).webp().toBuffer()
  } catch {
    return null
  }
}

export function toPermanentKey(file: FileRow): string {
  const { workspaceId, uploadedById, key } = file

  if (workspaceId === null) return toAccountKey(uploadedById, key)

  return toWorkspaceKey(workspaceId, key)
}

export function toFileRecord(file: FileRow): FileRecord {
  const { id, purpose, name, mime, size, status, createdAt } = file

  return {
    id,
    purpose,
    name,
    mime,
    size,
    status,
    createdAt: createdAt.toISOString(),
  }
}

async function detectMime(head: Uint8Array): Promise<string | undefined> {
  try {
    const detected = await fileTypeFromBuffer(head)

    return detected?.mime.replace(MIME_PARAMETERS_PATTERN, '')
  } catch {
    return
  }
}
