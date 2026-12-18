import {
  MENTION_FALLBACK_LABEL,
  MENTION_LABEL_SEPARATOR,
  MENTION_SCHEME,
  MENTION_UNSAFE_LABEL_PATTERN,
} from '@/mentions/constants'

export function formatMention(userId: string, name: string): string {
  const label = name
    .replace(MENTION_UNSAFE_LABEL_PATTERN, MENTION_LABEL_SEPARATOR)
    .trim()

  return `@[${label || MENTION_FALLBACK_LABEL}](${MENTION_SCHEME}:${userId})`
}
