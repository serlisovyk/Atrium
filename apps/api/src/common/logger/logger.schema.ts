import { z } from 'zod'

export const loggedRequestUrlSchema = z.object({
  url: z.string().optional(),
  originalUrl: z.string().optional(),
})

export const loggedRequestActorSchema = z.object({
  user: z.object({ id: z.string() }).optional(),
  workspace: z.object({ workspace: z.object({ id: z.string() }) }).optional(),
})
