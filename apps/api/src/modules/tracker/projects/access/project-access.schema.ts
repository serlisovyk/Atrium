import { projectParamsSchema } from '@atrium/shared'

export const projectToolSchema = projectParamsSchema.extend({
  slug: projectParamsSchema.shape.slug.describe(
    'The slug of the workspace, the part of its address.',
  ),
  key: projectParamsSchema.shape.key.describe(
    'The key of the project, 2 to 5 Latin capital letters, such as WEB.',
  ),
})
