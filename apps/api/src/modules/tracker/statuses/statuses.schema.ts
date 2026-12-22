import { createStatusRequestSchema } from '@atrium/shared'
import { projectToolSchema } from '@modules/tracker/projects/access'

export const createStatusToolSchema = projectToolSchema.extend({
  name: createStatusRequestSchema.shape.name.describe('The name of the status.'),
  category: createStatusRequestSchema.shape.category.describe(
    'What the status means: backlog and unstarted are work not yet started, started is work in progress, done is finished work, canceled is dropped work.',
  ),
  color: createStatusRequestSchema.shape.color.describe(
    'The color of the status on the board.',
  ),
})
