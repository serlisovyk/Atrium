import { UPLOAD_PLACEHOLDER_LINES_PATTERN } from '@shared/constants'

export function stripUploadPlaceholders(text: string) {
  return text.replace(UPLOAD_PLACEHOLDER_LINES_PATTERN, '')
}
