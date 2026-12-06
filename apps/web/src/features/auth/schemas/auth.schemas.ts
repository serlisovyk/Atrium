import { z } from 'zod'

export const loginSearchSchema = z.object({
  redirect: z.string().optional().catch(undefined),
  reset: z.literal(true).optional().catch(undefined),
})
