import { z } from 'zod'
import { createSprintRequestSchema, FIELD_ERROR_CODE } from '@atrium/shared'
import type { SprintDatesValues } from '../types'

const { name, goal } = createSprintRequestSchema.shape

const dateSchema = z.union([z.literal(''), z.iso.date()])

function refineDatesOrder(values: SprintDatesValues, context: z.RefinementCtx) {
  const { startDate, endDate } = values

  const hasBoth = startDate !== '' && endDate !== ''

  const isOutOfOrder = hasBoth && endDate < startDate

  if (!isOutOfOrder) return

  context.addIssue({
    code: 'custom',
    path: ['endDate'],
    message: FIELD_ERROR_CODE.INVALID,
  })
}

export const sprintFormSchema = z
  .object({
    name: z.union([z.literal(''), name.unwrap()]),
    goal: goal.unwrap(),
    startDate: dateSchema,
    endDate: dateSchema,
  })
  .superRefine(refineDatesOrder)

export const startSprintFormSchema = z
  .object({
    goal: goal.unwrap(),
    startDate: dateSchema,
    endDate: dateSchema,
  })
  .superRefine(refineDatesOrder)

export const completeSprintFormSchema = z.object({
  moveTo: z.union([z.literal(''), z.uuid()]),
})

export const burndownStateSchema = z.enum(['open', 'closed'])
