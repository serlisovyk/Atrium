import type { z } from 'zod'
import type {
  acceptInviteResponseSchema,
  createInviteRequestSchema,
  createInviteResponseSchema,
  invitePreviewResponseSchema,
  inviteSchema,
  invitesResponseSchema,
} from '@/invites/schemas'

export type Invite = z.infer<typeof inviteSchema>

export type InvitePreviewResponse = z.infer<typeof invitePreviewResponseSchema>

export type CreateInviteRequest = z.infer<typeof createInviteRequestSchema>

export type CreateInviteResponse = z.infer<typeof createInviteResponseSchema>

export type InvitesResponse = z.infer<typeof invitesResponseSchema>

export type AcceptInviteResponse = z.infer<typeof acceptInviteResponseSchema>
