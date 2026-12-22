import { z } from 'zod'
import { TASK_SPRINT_FILTER } from '@atrium/shared'
import { projectToolSchema } from '@modules/tracker/projects/access'

export const getBoardToolSchema = projectToolSchema.extend({
  sprint: z
    .array(z.enum(TASK_SPRINT_FILTER))
    .optional()
    .describe(
      'Which cards: active for the running sprint, none for tasks in no sprint, all for every task. Without it, the running sprint if the project has one.',
    ),
})
