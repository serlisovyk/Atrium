import { taskKeySchema, type SearchFragmentPiece } from '@atrium/shared'
import { parseTaskKey } from '@modules/tracker/tasks'
import {
  SEARCH_MARK_START,
  SEARCH_MARK_STOP,
  SEARCH_WORD_SEPARATOR,
  SEARCH_WORDS_MAX,
} from './search.constants'
import type { ParsedSearch, SearchTaskKey } from './search.types'

function toTaskKeyOf(text: string): SearchTaskKey | null {
  const key = text.toUpperCase()

  if (!taskKeySchema.safeParse(key).success) return null

  return parseTaskKey(key)
}

export function parseSearchQuery(text: string): ParsedSearch {
  const words = text
    .split(SEARCH_WORD_SEPARATOR)
    .filter(Boolean)
    .slice(0, SEARCH_WORDS_MAX)

  const tsQuery =
    words.length > 0 ? words.map((word) => `${word}:*`).join(' & ') : null

  return { text, tsQuery, taskKey: toTaskKeyOf(text) }
}

export function toFragment(headline: string): SearchFragmentPiece[] {
  const pieces = headline.split(SEARCH_MARK_START).flatMap((part, index) => {
    if (index === 0) return [{ text: part, isMatch: false }]

    const [match = '', rest = ''] = part.split(SEARCH_MARK_STOP)

    return [
      { text: match, isMatch: true },
      { text: rest, isMatch: false },
    ]
  })

  return pieces.filter(({ text }) => text !== '')
}
