import { z } from 'zod'
import { createTaskTemplateRequestSchema } from '@atrium/shared'
import {
  estimateFormSchema,
  labelIdsFormSchema,
  pointsFormSchema,
} from '@features/tasks'

const { name, titlePrefix, description } = createTaskTemplateRequestSchema.shape

export const taskTemplateFormSchema = z.object({
  name,
  titlePrefix: titlePrefix.unwrap(),
  description: description.unwrap(),
  labelIds: labelIdsFormSchema,
  priority: createTaskTemplateRequestSchema.shape.priority.unwrap(),
  estimate: estimateFormSchema,
  points: pointsFormSchema,
})
