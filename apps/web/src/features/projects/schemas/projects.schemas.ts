import { z } from 'zod'
import { createProjectRequestSchema } from '@atrium/shared'

const { name, key, description } = createProjectRequestSchema.shape

export const createProjectFormSchema = z.object({
  name,
  key,
  description: description.unwrap(),
})
