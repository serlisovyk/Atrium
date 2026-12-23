import { z } from 'zod'

const redirectSchema = z.string().optional().catch(undefined)

export const loginSearchSchema = z.object({
  redirect: redirectSchema,
  reset: z.literal(true).optional().catch(undefined),
  deleted: z.literal(true).optional().catch(undefined),
})

export const registerSearchSchema = z.object({ redirect: redirectSchema })
