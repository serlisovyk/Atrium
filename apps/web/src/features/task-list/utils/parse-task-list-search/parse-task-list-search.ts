import type { z } from 'zod'
import { tasksQuerySchema } from '@atrium/shared'
import { PROJECT_VIEW } from '../../constants'
import type { TaskListSearch } from '../../types'

const FIELDS = tasksQuerySchema.shape

const TEXT_TYPES: readonly string[] = ['string', 'number', 'boolean']

interface FieldSchema<Output> {
  safeParse: (value: unknown) => z.ZodSafeParseResult<Output>
}

function toText(value: unknown) {
  if (!TEXT_TYPES.includes(typeof value)) return

  return String(value)
}

function pickText(value: unknown, schema: FieldSchema<unknown>) {
  const text = toText(value)

  if (text === undefined) return

  if (!schema.safeParse(text).success) return

  return text
}

function pickParsed<Output>(value: unknown, schema: FieldSchema<Output>) {
  const text = toText(value)

  if (text === undefined) return

  const result = schema.safeParse(text)

  if (!result.success) return

  return result.data
}

export function parseTaskListSearch(raw: Record<string, unknown>): TaskListSearch {
  const isList = raw.view === PROJECT_VIEW.LIST

  return {
    view: isList ? PROJECT_VIEW.LIST : undefined,
    statusId: pickText(raw.statusId, FIELDS.statusId),
    assignee: pickText(raw.assignee, FIELDS.assignee),
    labelId: pickText(raw.labelId, FIELDS.labelId),
    priority: pickText(raw.priority, FIELDS.priority),
    deadline: pickText(raw.deadline, FIELDS.deadline),
    sprint: pickText(raw.sprint, FIELDS.sprint),
    search: pickText(raw.search, FIELDS.search),
    sort: pickParsed(raw.sort, FIELDS.sort),
    direction: pickParsed(raw.direction, FIELDS.direction),
    page: pickParsed(raw.page, FIELDS.page),
  }
}
