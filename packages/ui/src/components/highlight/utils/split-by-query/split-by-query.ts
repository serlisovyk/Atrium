import type { TextSegment } from '@ui/types'

const SPECIAL_CHARACTERS = /[.*+?^${}()|[\]\\]/g

export function splitByQuery(text: string, query: string): TextSegment[] {
  const trimmed = query.trim()

  if (!trimmed) {
    return text ? [{ text, isMatch: false }] : []
  }

  const escaped = trimmed.replace(SPECIAL_CHARACTERS, '\\$&')

  return text
    .split(new RegExp(`(${escaped})`, 'i'))
    .map((part, index) => ({ text: part, isMatch: index % 2 === 1 }))
    .filter((segment) => segment.text !== '')
}
