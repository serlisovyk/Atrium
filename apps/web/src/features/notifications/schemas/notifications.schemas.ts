import { z } from 'zod'

export const notificationCountSchema = z.object({
  count: z.number().int().min(1),
})
