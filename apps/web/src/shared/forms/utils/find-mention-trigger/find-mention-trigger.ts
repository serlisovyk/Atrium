import { PROJECT_MEMBERS_SEARCH_MAX_LENGTH } from '@atrium/shared'
import type { MentionTrigger } from '../../types'

const EDGE = String.raw`[^\s@\[\]]`

const INNER = String.raw`[^@\[\]\r\n]`

const MIDDLE_LENGTH = PROJECT_MEMBERS_SEARCH_MAX_LENGTH - 2

const TRIGGER_PATTERN = new RegExp(
  String.raw`(?:^|[\s(])@(${EDGE}(?:${INNER}{0,${MIDDLE_LENGTH}}${EDGE})?)?$`,
)

export function findMentionTrigger(
  text: string,
  caret: number,
): MentionTrigger | null {
  const match = TRIGGER_PATTERN.exec(text.slice(0, caret))

  if (!match) return null

  const query = match[1] ?? ''

  return { start: caret - query.length - 1, query }
}
