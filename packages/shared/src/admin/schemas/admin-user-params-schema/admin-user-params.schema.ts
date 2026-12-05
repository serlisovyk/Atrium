import { z } from 'zod'

export const adminUserParamsSchema = z.object({ id: z.uuid() })
