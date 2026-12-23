import { ATTACHMENT_KIND_PATTERNS } from '../../constants'
import type { AttachmentKind } from '../../types'

export function getAttachmentKind(mime: string): AttachmentKind {
  const match = ATTACHMENT_KIND_PATTERNS.find(({ pattern }) => pattern.test(mime))

  return match?.kind ?? 'other'
}
