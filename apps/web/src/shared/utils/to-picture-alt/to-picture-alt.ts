import { PICTURE_ALT_UNSAFE_PATTERN } from './constants'

export function toPictureAlt(name: string) {
  return name.replace(PICTURE_ALT_UNSAFE_PATTERN, ' ').trim()
}
