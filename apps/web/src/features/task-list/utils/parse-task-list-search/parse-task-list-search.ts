import type { z } from 'zod'
import { tasksQuerySchema, timeReportQuerySchema } from '@atrium/shared'
import { NO_PERIOD, SEARCH_VIEWS } from '../../constants'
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

function pickPeriod(raw: Record<string, unknown>) {
  const result = timeReportQuerySchema.safeParse({
    from: toText(raw.from),
    to: toText(raw.to),
  })

  if (!result.success) return NO_PERIOD

  return result.data
}

export function parseTaskListSearch(raw: Record<string, unknown>): TaskListSearch {
  const view = SEARCH_VIEWS.find((value) => value === raw.view)

  return {
    view,
    statusId: pickText(raw.statusId, FIELDS.statusId),
    assignee: pickText(raw.assignee, FIELDS.assignee),
    labelId: pickText(raw.labelId, FIELDS.labelId),
    priority: pickText(raw.priority, FIELDS.priority),
    deadline: pickText(raw.deadline, FIELDS.deadline),
    sprint: pickText(raw.sprint, FIELDS.sprint),
    ...pickPeriod(raw),
    search: pickText(raw.search, FIELDS.search),
    sort: pickParsed(raw.sort, FIELDS.sort),
    direction: pickParsed(raw.direction, FIELDS.direction),
    page: pickParsed(raw.page, FIELDS.page),
  }
}
