import { z } from 'zod'
import { projectParamsSchema } from '@/projects/schemas'
import {
  SPRINT_DATES_ORDER_ISSUE,
  SPRINT_GOAL_MAX_LENGTH,
  SPRINT_NAME_MAX_LENGTH,
  SPRINT_NAME_MIN_LENGTH,
  SPRINT_STATE,
} from '../constants'
import type { SprintDates } from '../types'

export const sprintStateSchema = z.enum(SPRINT_STATE)

const sprintNameSchema = z
  .string()
  .trim()
  .min(SPRINT_NAME_MIN_LENGTH)
  .max(SPRINT_NAME_MAX_LENGTH)

const sprintGoalSchema = z.string().trim().max(SPRINT_GOAL_MAX_LENGTH)

const sprintDateSchema = z.iso.date()

function areDatesInOrder(dates: SprintDates): boolean {
  const { startDate, endDate } = dates

  if (!startDate || !endDate) return true

  const isInOrder = startDate <= endDate

  return isInOrder
}

export const sprintSchema = z.object({
  id: z.uuid(),
  number: z.number().int().min(1),
  name: z.string(),
  goal: z.string(),
  startDate: sprintDateSchema.nullable(),
  endDate: sprintDateSchema.nullable(),
  state: sprintStateSchema,
  startPoints: z.number().int().nullable(),
  completedPoints: z.number().int().nullable(),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
})

export const sprintParamsSchema = projectParamsSchema.extend({ id: z.uuid() })

export const createSprintRequestSchema = z
  .object({
    name: sprintNameSchema.optional(),
    goal: sprintGoalSchema.default(''),
    startDate: sprintDateSchema.nullable().default(null),
    endDate: sprintDateSchema.nullable().default(null),
  })
  .refine(areDatesInOrder, SPRINT_DATES_ORDER_ISSUE)

export const updateSprintRequestSchema = z
  .object({
    name: sprintNameSchema.optional(),
    goal: sprintGoalSchema.optional(),
    startDate: sprintDateSchema.nullable().optional(),
    endDate: sprintDateSchema.nullable().optional(),
  })
  .refine((body) => Object.keys(body).length > 0)
  .refine(areDatesInOrder, SPRINT_DATES_ORDER_ISSUE)

export const completeSprintRequestSchema = z.object({
  moveTo: z.uuid().nullable().default(null),
})

export const sprintResponseSchema = z.object({ sprint: sprintSchema })

export const sprintsResponseSchema = z.object({ sprints: z.array(sprintSchema) })
