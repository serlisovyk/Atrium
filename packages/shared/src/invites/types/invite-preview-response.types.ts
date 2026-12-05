import type { z } from 'zod'
import type { invitePreviewResponseSchema } from '@/invites/schemas'

export type InvitePreviewResponse = z.infer<typeof invitePreviewResponseSchema>
