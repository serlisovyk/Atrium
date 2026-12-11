import { z } from 'zod'
import { createSprintRequestSchema, FIELD_ERROR_CODE } from '@atrium/shared'

const { name, goal } = createSprintRequestSchema.shape

const dateSchema = z.union([z.literal(''), z.iso.date()])

export const sprintFormSchema = z
  .object({
    name: z.union([z.literal(''), name.unwrap()]),
    goal: goal.unwrap(),
    startDate: dateSchema,
    endDate: dateSchema,
  })
  .superRefine((values, context) => {
    const { startDate, endDate } = values

    const hasBoth = startDate !== '' && endDate !== ''

    const isOutOfOrder = hasBoth && endDate < startDate

    if (!isOutOfOrder) return

    context.addIssue({
      code: 'custom',
      path: ['endDate'],
      message: FIELD_ERROR_CODE.INVALID,
    })
  })
