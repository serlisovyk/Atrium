import type { z } from 'zod'
import type { recentTaskSchema } from '../schemas'

export type RecentTask = z.infer<typeof recentTaskSchema>

export type NewRecentTask = Omit<RecentTask, 'openedAt'>
