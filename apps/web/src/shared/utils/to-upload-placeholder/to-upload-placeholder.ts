import { UPLOAD_PLACEHOLDER_SCHEME } from '@shared/constants'

export function toUploadPlaceholder(key: string, alt: string) {
  return `![${alt}](${UPLOAD_PLACEHOLDER_SCHEME}${key})`
}
