import { MENTION_PATTERN } from '@/mentions/constants'
import type { Mention } from '@/mentions/types'
import { maskCode } from '../mask-code'

const LABEL_OFFSET = 2

export function findMentions(markdown: string): Mention[] {
  const matches = maskCode(markdown).matchAll(MENTION_PATTERN)

  return [...matches].map((match) => {
    const [text = '', label = '', userId = ''] = match

    const start = match.index
    const labelStart = start + LABEL_OFFSET

    return {
      userId: userId.toLowerCase(),
      label: markdown.slice(labelStart, labelStart + label.length),
      start,
      end: start + text.length,
    }
  })
}
