import { z } from 'zod'

export const inviteParamsSchema = z.object({ id: z.uuid() })
