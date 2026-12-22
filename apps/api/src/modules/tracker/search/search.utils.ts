import {
  taskKeySchema,
  type SearchComment,
  type SearchFragmentPiece,
  type SearchProject,
  type SearchTask,
} from '@atrium/shared'
import type { UserSummary } from '@modules/identity/users'
import { parseTaskKey, toTaskKey, type TaskKeyParts } from '@modules/tracker/tasks'
import {
  HEADLINE_MATCH_START,
  HEADLINE_MATCH_END,
  SEARCH_WORD_SEPARATOR,
  SEARCH_WORDS_MAX,
} from './search.constants'
import type {
  ParsedSearch,
  SearchCommentRow,
  SearchProjectRow,
  SearchTaskRow,
} from './search.types'

function toTaskKeyOf(text: string): TaskKeyParts | null {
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
  const pieces = headline.split(HEADLINE_MATCH_START).flatMap((part, index) => {
    if (index === 0) return [{ text: part, isMatch: false }]

    const [match = '', rest = ''] = part.split(HEADLINE_MATCH_END)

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

export function toSearchProject(
  row: SearchProjectRow,
  iconUrls: ReadonlyMap<string, string | null>,
): SearchProject {
  const iconUrl = iconUrls.get(row.id) ?? null

  return { ...row, iconUrl }
}

function toSearchAuthor(
  row: SearchCommentRow,
  authors: ReadonlyMap<string, UserSummary>,
): SearchComment['author'] {
  const { authorId, authorName } = row

  if (!authorId || !authorName) return null

  const avatarUrl = authors.get(authorId)?.avatarUrl ?? null

  return { id: authorId, name: authorName, avatarUrl }
}

export function toSearchComment(
  row: SearchCommentRow,
  authors: ReadonlyMap<string, UserSummary>,
): SearchComment {
  const { id, createdAt, taskNumber, taskTitle } = row

  const { projectKey, projectName, isArchived, headline } = row

  return {
    id,
    author: toSearchAuthor(row, authors),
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
