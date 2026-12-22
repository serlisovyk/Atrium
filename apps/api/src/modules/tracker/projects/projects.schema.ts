import {
  createProjectRequestSchema,
  updateProjectRequestSchema,
} from '@atrium/shared'
import { NO_PROJECT_CHANGES_MESSAGE } from './projects.constants'
import { projectToolSchema } from './access'

export const listProjectsToolSchema = projectToolSchema.pick({ slug: true })

export const createProjectToolSchema = createProjectRequestSchema.extend({
  slug: projectToolSchema.shape.slug,
  name: createProjectRequestSchema.shape.name.describe('The name of the project.'),
  key: createProjectRequestSchema.shape.key.describe(
    'The key of the new project, 2 to 5 Latin capital letters, unique in the workspace. It prefixes the numbers of its tasks.',
  ),
  description: createProjectRequestSchema.shape.description.describe(
    'What the project is about.',
  ),
  copyStatusesFrom: createProjectRequestSchema.shape.copyStatusesFrom.describe(
    'The key of a project whose statuses and labels the new one copies.',
  ),
})

export const updateProjectToolSchema = projectToolSchema
  .extend({
    name: updateProjectRequestSchema.shape.name.describe('The new name.'),
    description: updateProjectRequestSchema.shape.description.describe(
      'The new description.',
    ),
    sprintsEnabled: updateProjectRequestSchema.shape.sprintsEnabled.describe(
      'Whether the project works with sprints.',
    ),
  })
  .refine(
    (input) => updateProjectRequestSchema.safeParse(input).success,
    NO_PROJECT_CHANGES_MESSAGE,
  )
