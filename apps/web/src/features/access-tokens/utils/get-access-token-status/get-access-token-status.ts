import type { AccessToken } from '@atrium/shared'
import { ACCESS_TOKEN_STATUS } from '../../constants'
import type { AccessTokenStatus } from '../../types'

export function getAccessTokenStatus(
  { expiresAt, revokedAt }: AccessToken,
  now: Date,
): AccessTokenStatus {
  if (revokedAt !== null) return ACCESS_TOKEN_STATUS.REVOKED

  if (expiresAt !== null && new Date(expiresAt).getTime() <= now.getTime()) {
    return ACCESS_TOKEN_STATUS.EXPIRED
  }

  return ACCESS_TOKEN_STATUS.ACTIVE
}
