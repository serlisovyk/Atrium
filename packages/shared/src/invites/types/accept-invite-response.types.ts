import type { z } from 'zod'
import type { acceptInviteResponseSchema } from '@/invites/schemas'

export type AcceptInviteResponse = z.infer<typeof acceptInviteResponseSchema>
