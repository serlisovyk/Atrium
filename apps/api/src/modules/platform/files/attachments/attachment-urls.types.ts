import type { LinkableFile } from '../files.types'

export interface AttachmentFile extends LinkableFile {
  size: number
  previewKey: string | null
}

export interface AttachmentUrls {
  url: string
  previewUrl: string | null
  expiresAt: string
}
