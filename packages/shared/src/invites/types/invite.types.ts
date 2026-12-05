import type { z } from 'zod'
import type { inviteSchema } from '@/invites/schemas'

export type Invite = z.infer<typeof inviteSchema>
