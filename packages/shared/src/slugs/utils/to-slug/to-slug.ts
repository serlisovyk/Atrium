import {
  EDGE_HYPHEN_PATTERN,
  NON_SLUG_CHARACTER_PATTERN,
  SLUG_MAX_LENGTH,
  SLUG_MIN_LENGTH,
} from '@/slugs/constants'
import { transliterate } from '../transliterate'
import { truncateSlug } from '../truncate-slug'

export function toSlug(text: string): string {
  const slug = transliterate(text)
    .replace(NON_SLUG_CHARACTER_PATTERN, '-')
    .replace(EDGE_HYPHEN_PATTERN, '')

  const truncatedSlug = truncateSlug(slug, SLUG_MAX_LENGTH)

  if (truncatedSlug.length < SLUG_MIN_LENGTH) return ''

  return truncatedSlug
}
