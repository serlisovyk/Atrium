import { z } from 'zod'
import {
  LIST_PAGE_MAX,
  LIST_PAGE_SIZE_DEFAULT,
  LIST_PAGE_SIZE_MAX,
} from '@/pagination/constants'
import { statusCategorySchema } from '@/statuses/schemas'
import {
  SORT_DIRECTION,
  TASK_ASSIGNEE_FILTER,
  TASK_DEADLINE_FILTER,
  DEADLINES_NEEDING_TODAY,
  TASK_SORT,
  TASK_SPRINT_FILTER,
  TASKS_FILTER_VALUES_MAX,
  TASKS_SEARCH_MAX_LENGTH,
  VALUE_SEPARATOR,
} from '../constants'
import { taskPrioritySchema } from './task.schemas'

function listOf<Item extends z.ZodType<unknown, string>>(item: Item) {
  return z
    .string()
    .transform((value) =>
      value
        .split(VALUE_SEPARATOR)
        .map((part) => part.trim())
        .filter(Boolean),
    )
    .pipe(z.array(item).max(TASKS_FILTER_VALUES_MAX))
}

const assigneeSchema = z.union([z.enum(TASK_ASSIGNEE_FILTER), z.uuid()])

const sprintSchema = z.union([z.enum(TASK_SPRINT_FILTER), z.uuid()])

export const taskSortSchema = z.enum(TASK_SORT)

export const sortDirectionSchema = z.enum(SORT_DIRECTION)

export const taskDeadlineFilterSchema = z.enum(TASK_DEADLINE_FILTER)

export const boardQuerySchema = z.object({
  sprint: listOf(sprintSchema).optional(),
})

export const tasksQuerySchema = z
  .object({
    statusId: listOf(z.uuid()).optional(),
    category: listOf(statusCategorySchema).optional(),
    assignee: listOf(assigneeSchema).optional(),
    labelId: listOf(z.uuid()).optional(),
    sprint: listOf(sprintSchema).optional(),
    priority: listOf(taskPrioritySchema).optional(),
    deadline: listOf(taskDeadlineFilterSchema).optional(),
    today: z.iso.date().optional(),
    search: z.string().trim().min(1).max(TASKS_SEARCH_MAX_LENGTH).optional(),
    sort: taskSortSchema.optional(),
    direction: sortDirectionSchema.optional(),
    page: z.coerce.number().int().min(1).max(LIST_PAGE_MAX).optional(),
    pageSize: z.coerce
      .number()
      .int()
      .min(1)
      .max(LIST_PAGE_SIZE_MAX)
      .default(LIST_PAGE_SIZE_DEFAULT),
  })
  .superRefine(({ deadline, today }, context) => {
    const needsToday = deadline?.some((value) =>
      DEADLINES_NEEDING_TODAY.includes(value),
    )

    if (needsToday && today === undefined) {
      context.addIssue({
        code: 'invalid_type',
        expected: 'string',
        path: ['today'],
        input: today,
      })
    }
  })
