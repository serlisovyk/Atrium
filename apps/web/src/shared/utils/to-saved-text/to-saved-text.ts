import { UPLOAD_PLACEHOLDER_LINES_PATTERN } from '@shared/constants'
import { stripUploadPlaceholders } from '../strip-upload-placeholders'

export function toSavedText(text: string, isRunning: (key: string) => boolean) {
  for (const [, key] of text.matchAll(UPLOAD_PLACEHOLDER_LINES_PATTERN)) {
    if (key && isRunning(key)) return null
  }

  return stripUploadPlaceholders(text)
}
