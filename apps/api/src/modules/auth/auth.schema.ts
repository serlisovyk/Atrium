import { z } from 'zod'

export const accessTokenPayloadSchema = z.object({
  sub: z.uuid(),
})
