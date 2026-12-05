import { z } from 'zod'

export const memberParamsSchema = z.object({ userId: z.uuid() })
