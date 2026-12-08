import { z } from 'zod'
import { createStatusRequestSchema } from '@atrium/shared'

const { name, color, category } = createStatusRequestSchema.shape

export const statusFormSchema = z.object({
  name,
  color: color.unwrap(),
  category,
})
