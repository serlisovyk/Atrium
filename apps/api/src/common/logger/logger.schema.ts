import { z } from 'zod'

export const loggedRequestSchema = z.object({
  url: z.string().optional(),
  originalUrl: z.string().optional(),
  user: z.object({ id: z.string() }).optional(),
  workspace: z.object({ workspace: z.object({ id: z.string() }) }).optional(),
})
