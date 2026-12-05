import { z } from 'zod'
import { inviteSchema } from '../invite-schema'

export const invitesResponseSchema = z.object({ invites: z.array(inviteSchema) })
