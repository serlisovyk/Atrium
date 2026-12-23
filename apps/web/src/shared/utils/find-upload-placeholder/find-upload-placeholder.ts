import { UPLOAD_PLACEHOLDER_SCHEME } from '@shared/constants'

export function findUploadPlaceholder(text: string, key: string) {
  const pattern = new RegExp(
    `!\\[[^\\]\\n]*\\]\\(${UPLOAD_PLACEHOLDER_SCHEME}${key}\\)`,
  )

  const match = pattern.exec(text)

  if (!match) return null

  return { start: match.index, end: match.index + match[0].length }
}
