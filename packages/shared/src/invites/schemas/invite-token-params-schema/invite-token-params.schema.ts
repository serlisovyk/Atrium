import { z } from 'zod'
import { INVITE_TOKEN_MAX_LENGTH } from '../../constants'

export const inviteTokenParamsSchema = z.object({
  token: z.string().min(1).max(INVITE_TOKEN_MAX_LENGTH),
})
