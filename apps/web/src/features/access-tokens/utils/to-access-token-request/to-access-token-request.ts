import type { CreateAccessTokenRequest } from '@atrium/shared'
import { MS_PER_DAY } from '@shared/constants'
import {
  ACCESS_TOKEN_EXPIRY,
  END_OF_DAY_TIME,
  EXPIRY_PRESET_DAYS,
} from '../../constants'
import type { AccessTokenFormValues } from '../../types'

function toExpiresAt({ expiry, expiresOn }: AccessTokenFormValues) {
  switch (expiry) {
    case ACCESS_TOKEN_EXPIRY.NONE:
      return null
    case ACCESS_TOKEN_EXPIRY.CUSTOM:
      return new Date(`${expiresOn}${END_OF_DAY_TIME}`).toISOString()
    default:
      return new Date(
        Date.now() + EXPIRY_PRESET_DAYS[expiry] * MS_PER_DAY,
      ).toISOString()
  }
}

export function toAccessTokenRequest(
  values: AccessTokenFormValues,
): CreateAccessTokenRequest {
  return {
    name: values.name,
    scopes: values.scopes,
    expiresAt: toExpiresAt(values),
  }
}
