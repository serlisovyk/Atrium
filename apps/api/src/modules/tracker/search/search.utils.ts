import {
  taskKeySchema,
  type SearchComment,
  type SearchFragmentPiece,
  type SearchTask,
} from '@atrium/shared'
import { parseTaskKey, toTaskKey } from '@modules/tracker/tasks'
import {
  SEARCH_MARK_START,
  SEARCH_MARK_STOP,
  SEARCH_WORD_SEPARATOR,
  SEARCH_WORDS_MAX,
} from './search.constants'
import type {
  ParsedSearch,
  SearchCommentRow,
  SearchTaskKey,
  SearchTaskRow,
} from './search.types'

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

export function toSearchTask(row: SearchTaskRow): SearchTask {
  const { id, number, title, projectKey, projectName, isArchived, headline } = row

  const { statusId, statusName, statusColor, statusCategory } = row

  return {
    id,
    number,
    key: toTaskKey(projectKey, number),
    title,
    status: {
      id: statusId,
      name: statusName,
      color: statusColor,
      category: statusCategory,
    },
    project: { key: projectKey, name: projectName },
    isArchived,
    fragment: toFragment(headline),
  }
}

export function toSearchComment(row: SearchCommentRow): SearchComment {
  const { id, createdAt, authorId, authorName, taskNumber, taskTitle } = row

  const { projectKey, projectName, isArchived, headline } = row

  return {
    id,
    author: authorId && authorName ? { id: authorId, name: authorName } : null,
    createdAt: createdAt.toISOString(),
    task: {
      number: taskNumber,
      key: toTaskKey(projectKey, taskNumber),
      title: taskTitle,
    },
    project: { key: projectKey, name: projectName },
    isArchived,
    fragment: toFragment(headline),
  }
}
