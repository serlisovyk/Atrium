import type { AuditDetails } from '@atrium/shared'

export interface ResetLinkRequest {
  actorId: string
  userId: string
  details?: AuditDetails
}

export interface NewResetLink {
  userId: string
  tokenHash: string
  expiresAt: Date
}
