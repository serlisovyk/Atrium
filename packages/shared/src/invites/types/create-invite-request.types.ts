import type { z } from 'zod'
import type { createInviteRequestSchema } from '@/invites/schemas'

export type CreateInviteRequest = z.infer<typeof createInviteRequestSchema>
