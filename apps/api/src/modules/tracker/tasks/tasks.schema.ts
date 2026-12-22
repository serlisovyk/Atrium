import { z } from 'zod'
import {
  createLabelRequestSchema,
  createStatusRequestSchema,
  createTaskRequestSchema,
  emailSchema,
  TASK_ASSIGNEE_FILTER,
  TASK_DEADLINE_FILTER,
  TASK_LABELS_MAX,
  TASK_PRIORITY,
  TASK_SPRINT_FILTER,
  taskKeySchema,
  tasksQuerySchema,
  updateSprintRequestSchema,
  updateTaskRequestSchema,
} from '@atrium/shared'
import { projectToolSchema } from '@modules/tracker/projects/access'
import { normalizeTaskKey } from './tasks.utils'
import {
  DEADLINE_NEEDS_TODAY_MESSAGE,
  DESCRIPTION_NEEDS_VERSION_MESSAGE,
  FIRST_PAGE,
  NO_TASK_CHANGES_MESSAGE,
  TASK_ADDRESS_FIELDS,
  WRONG_TASK_KEY_MESSAGE,
} from './tasks.constants'

export const taskKeyToolSchema = z
  .string()
  .transform(normalizeTaskKey)
  .refine((key) => taskKeySchema.safeParse(key).success, WRONG_TASK_KEY_MESSAGE)

export const taskToolSchema = projectToolSchema.pick({ slug: true }).extend({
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

export const moveTaskToolSchema = taskToolSchema.extend({
  status: createStatusRequestSchema.shape.name.describe(
    'The name of the status of the target column, in any letter case.',
  ),
  after: taskKeyToolSchema
    .optional()
    .describe('A task of the target column to put this one right after.'),
  before: taskKeyToolSchema
    .optional()
    .describe('A task of the target column to put this one right before.'),
})

const assigneeToolSchema = emailSchema.describe(
  'The email of the assignee, a member of the workspace who sees the project.',
)

const parentToolSchema = taskKeyToolSchema.describe(
  'The task this one is a subtask of, such as WEB-3, of the same project.',
)

const labelsToolSchema = z
  .array(createLabelRequestSchema.shape.name)
  .max(TASK_LABELS_MAX)

const sprintToolSchema = updateSprintRequestSchema.shape.name.unwrap()

export const createTaskToolSchema = projectToolSchema.extend({
  title: createTaskRequestSchema.shape.title.describe('The title of the task.'),
  description: createTaskRequestSchema.shape.description.describe(
    'The description, in Markdown.',
  ),
  status: createStatusRequestSchema.shape.name
    .optional()
    .describe(
      'The name of the status, in any letter case. Without it, the status for new tasks.',
    ),
  assignee: assigneeToolSchema.optional(),
  dueDate: createTaskRequestSchema.shape.dueDate.describe(
    'The due date as YYYY-MM-DD.',
  ),
  estimateMinutes: createTaskRequestSchema.shape.estimateMinutes.describe(
    'The estimate in minutes, a multiple of 15 up to 2400: 2 hours is 120.',
  ),
  priority: createTaskRequestSchema.shape.priority,
  points: createTaskRequestSchema.shape.points.describe(
    'Story points; a subtask has none.',
  ),
  parent: parentToolSchema.optional(),
  labels: labelsToolSchema
    .optional()
    .describe('The names of the labels of the task, as list-labels answers them.'),
  sprint: sprintToolSchema
    .optional()
    .describe(
      'The name of a planned or an active sprint, or active for the running one.',
    ),
})

export const updateTaskToolSchema = taskToolSchema
  .extend({
    title: updateTaskRequestSchema.shape.title.describe('The new title.'),
    description: updateTaskRequestSchema.shape.description.describe(
      'The new description in Markdown, replacing the old one. Needs expectedUpdatedAt.',
    ),
    assignee: assigneeToolSchema.nullable().optional(),
    dueDate: updateTaskRequestSchema.shape.dueDate.describe(
      'The new due date as YYYY-MM-DD, or null to clear it.',
    ),
    estimateMinutes: updateTaskRequestSchema.shape.estimateMinutes.describe(
      'The new estimate in minutes, a multiple of 15 up to 2400 (2 hours is 120), or null to clear it.',
    ),
    priority: updateTaskRequestSchema.shape.priority,
    points: updateTaskRequestSchema.shape.points.describe(
      'The new story points, or null to clear them; a subtask has none.',
    ),
    parent: parentToolSchema.nullable().optional(),
    labels: labelsToolSchema
      .optional()
      .describe(
        'The names of the labels, replacing all labels of the task; an empty list clears them.',
      ),
    sprint: sprintToolSchema
      .nullable()
      .optional()
      .describe(
        'The name of a planned or an active sprint, active for the running one, or null to take the task out of its sprint.',
      ),
    expectedUpdatedAt: updateTaskRequestSchema.shape.expectedUpdatedAt.describe(
      'The updatedAt of the task as get-task answered it.',
    ),
  })
  .refine(
    (input) =>
      Object.keys(input).some((field) => !TASK_ADDRESS_FIELDS.includes(field)),
    NO_TASK_CHANGES_MESSAGE,
  )
  .refine(
    ({ description, expectedUpdatedAt }) =>
      description === undefined || expectedUpdatedAt !== undefined,
    DESCRIPTION_NEEDS_VERSION_MESSAGE,
  )
