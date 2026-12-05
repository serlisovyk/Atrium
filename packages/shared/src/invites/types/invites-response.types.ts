import type { z } from 'zod'
import type { invitesResponseSchema } from '@/invites/schemas'

export type InvitesResponse = z.infer<typeof invitesResponseSchema>
