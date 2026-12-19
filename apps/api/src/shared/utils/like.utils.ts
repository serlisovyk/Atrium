import { LIKE_WILDCARD_PATTERN } from '../constants/like.constants'

export function escapeLikeText(text: string): string {
  return text.replace(LIKE_WILDCARD_PATTERN, String.raw`\$&`)
}
