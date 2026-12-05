import { createInviteRequestSchema } from '@atrium/shared'
import { UNLIMITED_USES } from '../../constants'
import type { InviteFormValues } from '../../types'

export function toInviteRequest({ role, expiresInDays, maxUses }: InviteFormValues) {
  return createInviteRequestSchema.parse({
    role,
    expiresInDays: Number(expiresInDays),
    maxUses: maxUses === UNLIMITED_USES ? null : Number(maxUses),
  })
}
