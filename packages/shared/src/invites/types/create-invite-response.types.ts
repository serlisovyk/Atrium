import type { z } from 'zod'
import type { createInviteResponseSchema } from '@/invites/schemas'

export type CreateInviteResponse = z.infer<typeof createInviteResponseSchema>
