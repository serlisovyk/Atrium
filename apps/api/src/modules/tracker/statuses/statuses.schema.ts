import { createStatusRequestSchema, updateStatusRequestSchema } from '@atrium/shared'
import { projectToolSchema } from '@modules/tracker/projects/access'
import { NO_STATUS_CHANGES_MESSAGE } from './statuses.constants'

export const createStatusToolSchema = projectToolSchema.extend({
  name: createStatusRequestSchema.shape.name.describe('The name of the status.'),
  category: createStatusRequestSchema.shape.category.describe(
    'What the status means: backlog and unstarted are work not yet started, started is work in progress, done is finished work, canceled is dropped work.',
  ),
  color: createStatusRequestSchema.shape.color.describe(
    'The color of the status on the board.',
  ),
})

export const statusToolSchema = projectToolSchema.extend({
  status: createStatusRequestSchema.shape.name.describe(
    'The current name of the status, in any letter case.',
  ),
})

export const updateStatusToolSchema = statusToolSchema
  .extend({
    name: updateStatusRequestSchema.shape.name.describe('The new name.'),
    color: updateStatusRequestSchema.shape.color.describe('The new color.'),
    category: updateStatusRequestSchema.shape.category.describe(
      'The new category: backlog, unstarted, started, done or canceled.',
    ),
  })
  .refine(
    (input) => updateStatusRequestSchema.safeParse(input).success,
    NO_STATUS_CHANGES_MESSAGE,
  )

export const reorderStatusToolSchema = statusToolSchema.extend({
  after: createStatusRequestSchema.shape.name
    .optional()
    .describe(
      'The name of the status to put this one right after. Leave it out to make it the first.',
    ),
})

export const deleteStatusToolSchema = statusToolSchema.extend({
  moveTo: createStatusRequestSchema.shape.name
    .optional()
    .describe(
      'The name of the status that takes the tasks of the deleted one. Needed when it holds tasks.',
    ),
})
