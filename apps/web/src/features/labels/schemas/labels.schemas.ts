import { z } from 'zod'
import { createLabelRequestSchema } from '@atrium/shared'

const { name, color } = createLabelRequestSchema.shape

export const labelFormSchema = z.object({
  name,
  color: color.unwrap(),
})
