import { z } from 'zod'
import { inviteSchema } from '../invite-schema'

export const createInviteResponseSchema = z.object({
  invite: inviteSchema,
  token: z.string().min(1),
})
