import { z } from 'zod'

export const systemHelloResponseSchema = z.object({
  message: z.string(),
})
