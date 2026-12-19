import { z } from 'zod'
import { pageMetaSchema } from '@/pagination/schemas'
import { taskFeedUserSchema, taskParamsSchema } from '@/tasks/schemas'
import {
  TIME_ENTRY_MAX_MINUTES,
  TIME_ENTRY_MIN_MINUTES,
  TIME_ENTRY_NOTE_MAX_LENGTH,
} from '../constants'

const timeEntryDateSchema = z.iso.date()

const timeEntryMinutesSchema = z
  .number()
  .int()
  .min(TIME_ENTRY_MIN_MINUTES)
  .max(TIME_ENTRY_MAX_MINUTES)

const timeEntryNoteSchema = z.string().trim().max(TIME_ENTRY_NOTE_MAX_LENGTH)

export const timeEntrySchema = z.object({
  id: z.uuid(),
  taskId: z.uuid(),
  author: taskFeedUserSchema.nullable(),
  date: timeEntryDateSchema,
  minutes: z.number().int(),
  note: z.string(),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
})

export const timeEntryParamsSchema = taskParamsSchema.extend({
  entryId: z.uuid(),
})

export const createTimeEntryRequestSchema = z.object({
  date: timeEntryDateSchema,
  minutes: timeEntryMinutesSchema,
  note: timeEntryNoteSchema.default(''),
})

export const updateTimeEntryRequestSchema = z
  .object({
    date: timeEntryDateSchema.optional(),
    minutes: timeEntryMinutesSchema.optional(),
    note: timeEntryNoteSchema.optional(),
  })
  .refine((body) => Object.keys(body).length > 0)

export const timeEntryResponseSchema = z.object({ entry: timeEntrySchema })

export const timeEntriesResponseSchema = pageMetaSchema.extend({
  entries: z.array(timeEntrySchema),
})
