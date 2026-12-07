import { transliterate } from '@/slugs/utils'
import {
  NON_KEY_CHARACTER_PATTERN,
  PROJECT_KEY_MAX_LENGTH,
  PROJECT_KEY_MIN_LENGTH,
  PROJECT_KEY_SINGLE_WORD_LENGTH,
} from '../../constants'

export function toProjectKey(name: string): string {
  const words = transliterate(name)
    .split(/\s+/)
    .map((word) => word.replace(NON_KEY_CHARACTER_PATTERN, ''))
    .filter(Boolean)

  const [firstWord = ''] = words

  const letters =
    words.length === 1
      ? firstWord.slice(0, PROJECT_KEY_SINGLE_WORD_LENGTH)
      : words
          .slice(0, PROJECT_KEY_MAX_LENGTH)
          .map((word) => word.charAt(0))
          .join('')

  if (letters.length < PROJECT_KEY_MIN_LENGTH) return ''

  return letters.toUpperCase()
}
