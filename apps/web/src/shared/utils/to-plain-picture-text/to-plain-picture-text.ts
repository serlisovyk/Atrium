import { PICTURE_MARKDOWN_PATTERN } from './constants'

export function toPlainPictureText(text: string) {
  return text.replace(PICTURE_MARKDOWN_PATTERN, '$1')
}
