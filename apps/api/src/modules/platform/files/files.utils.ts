import { fileTypeFromBuffer } from 'file-type'
import sharp from 'sharp'
import {
  FILE_PURPOSE,
  FILE_STATUS,
  IMAGE_MIME_TYPES,
  TEXT_MIME_TYPES,
  type FilePurpose,
  type FileRecord,
} from '@atrium/shared'
import { toAccountKey, toPreviewKey, toWorkspaceKey } from '@common/storage'
import {
  ATTACHMENT_DISPOSITION,
  ENCODED_NAME_RESERVED_PATTERN,
  FALLBACK_NAME_UNSAFE_PATTERN,
  FILE_LINK_WINDOW_MS,
  IMAGE_PIXELS_MAX,
  IMAGE_RESIZE,
  INLINE_DISPOSITION,
  MIME_PARAMETERS_PATTERN,
  PREVIEW_RESIZE,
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

export function hasPreview(purpose: FilePurpose, mime: string): boolean {
  return purpose === FILE_PURPOSE.ATTACHMENT && isImageMime(mime)
}

export function toPreviewImage(image: Uint8Array): Promise<Buffer> {
  return sharp(image).resize(PREVIEW_RESIZE).webp().toBuffer()
}

export function toPermanentKey(file: FileRow): string {
  const { workspaceId, uploadedById, key } = file

  if (workspaceId === null) return toAccountKey(uploadedById, key)

  return toWorkspaceKey(workspaceId, key)
}

export function toObjectKeys(file: FileRow): string[] {
  const { status, key, previewKey, purpose, mime } = file

  if (status === FILE_STATUS.READY) {
    return [key, previewKey].filter((stored) => stored !== null)
  }

  const permanentKey = toPermanentKey(file)

  if (!hasPreview(purpose, mime)) return [key, permanentKey]

  return [key, permanentKey, toPreviewKey(permanentKey)]
}

export function toLinkSignedAt(now: Date): Date {
  return new Date(now.getTime() - (now.getTime() % FILE_LINK_WINDOW_MS))
}

export function toContentDisposition(
  name: string,
  mime: string,
  purpose: FilePurpose,
): string {
  const isImage = isImageMime(mime)

  if (isImage && purpose !== FILE_PURPOSE.ATTACHMENT) return INLINE_DISPOSITION

  const fallback = name.replace(FALLBACK_NAME_UNSAFE_PATTERN, '_')

  const encoded = encodeURIComponent(name).replace(
    ENCODED_NAME_RESERVED_PATTERN,
    toPercentCode,
  )

  const disposition = isImage ? INLINE_DISPOSITION : ATTACHMENT_DISPOSITION

  return `${disposition}; filename="${fallback}"; filename*=UTF-8''${encoded}`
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

function toPercentCode(character: string): string {
  return `%${character.charCodeAt(0).toString(16).toUpperCase()}`
}

async function detectMime(head: Uint8Array): Promise<string | undefined> {
  try {
    const detected = await fileTypeFromBuffer(head)

    return detected?.mime.replace(MIME_PARAMETERS_PATTERN, '')
  } catch {
    return
  }
}
