import { z } from 'zod'
import { parseJson } from '@shared/utils/parse-json'
import { RECENT_TASKS_MAX } from '../constants'

export const recentTaskSchema = z.object({
  workspaceSlug: z.string().min(1),
  projectKey: z.string().min(1),
  number: z.number().int().positive(),
  title: z.string(),
  openedAt: z.number(),
})

export const recentTasksSchema = z
  .string()
  .transform(parseJson)
  .pipe(z.array(recentTaskSchema).max(RECENT_TASKS_MAX))
