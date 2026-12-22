import { z } from 'zod'
import {
  createStatusRequestSchema,
  emailSchema,
  TASK_ASSIGNEE_FILTER,
  TASK_DEADLINE_FILTER,
  TASK_PRIORITY,
  TASK_SPRINT_FILTER,
  taskKeySchema,
  tasksQuerySchema,
} from '@atrium/shared'
import { projectToolSchema } from '@modules/tracker/projects/access'
import { normalizeTaskKey } from './tasks.utils'
import {
  DEADLINE_NEEDS_TODAY_MESSAGE,
  FIRST_PAGE,
  WRONG_TASK_KEY_MESSAGE,
} from './tasks.constants'

export const taskKeyToolSchema = z
  .string()
  .transform(normalizeTaskKey)
  .refine((key) => taskKeySchema.safeParse(key).success, WRONG_TASK_KEY_MESSAGE)

export const getTaskToolSchema = projectToolSchema.pick({ slug: true }).extend({
  task: taskKeyToolSchema.describe(
    'The task, named by the key of its project and its number, such as WEB-12.',
  ),
})

export const listTasksToolSchema = projectToolSchema
  .extend({
    status: createStatusRequestSchema.shape.name
      .optional()
      .describe('The name of one status, in any letter case.'),
    category: z
      .array(createStatusRequestSchema.shape.category)
      .optional()
      .describe('Only tasks in statuses of these categories.'),
    assignee: z
      .union([z.enum(TASK_ASSIGNEE_FILTER), emailSchema])
      .optional()
      .describe(
        'me for the tasks of the caller, none for the unassigned ones, or the email of a member.',
      ),
    priority: z.array(z.enum(TASK_PRIORITY)).optional(),
    deadline: z
      .array(z.enum(TASK_DEADLINE_FILTER))
      .optional()
      .describe(
        'Only tasks that are overdue, due this week or without a due date. overdue and thisWeek need today.',
      ),
    today: tasksQuerySchema.shape.today.describe(
      'The date of today as YYYY-MM-DD, for the deadline filter.',
    ),
    sprint: z
      .array(z.enum(TASK_SPRINT_FILTER))
      .optional()
      .describe('active for the running sprint, none for tasks in no sprint.'),
    search: tasksQuerySchema.shape.search.describe(
      'A part of the title, or the number or the key of a task.',
    ),
    sort: tasksQuerySchema.shape.sort.describe(
      'The order of the list; the board order without it.',
    ),
    direction: tasksQuerySchema.shape.direction,
    page: tasksQuerySchema.shape.page.default(FIRST_PAGE),
    pageSize: tasksQuerySchema.shape.pageSize,
  })
  .refine(
    ({ deadline, today }) =>
      tasksQuerySchema.safeParse({ deadline: deadline?.join(), today }).success,
    DEADLINE_NEEDS_TODAY_MESSAGE,
  )
