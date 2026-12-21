import { z } from 'zod'
import {
  accessTokenScopeSchema,
  createAccessTokenRequestSchema,
  FIELD_ERROR_CODE,
} from '@atrium/shared'
import { getLocalDate } from '@shared/utils/get-local-date'
import { ACCESS_TOKEN_EXPIRY } from '../constants'
import type { AccessTokenFormValues } from '../types'

const { name } = createAccessTokenRequestSchema.shape

function refineCustomDate(values: AccessTokenFormValues, context: z.RefinementCtx) {
  const { expiry, expiresOn } = values

  if (expiry !== ACCESS_TOKEN_EXPIRY.CUSTOM) return

  if (expiresOn === '') {
    context.addIssue({
      code: 'custom',
      path: ['expiresOn'],
      message: FIELD_ERROR_CODE.REQUIRED,
    })

    return
  }

  if (expiresOn < getLocalDate(new Date())) {
    context.addIssue({
      code: 'custom',
      path: ['expiresOn'],
      message: FIELD_ERROR_CODE.INVALID,
    })
  }
}

export const accessTokenFormSchema = z
  .object({
    name,
    scopes: z.array(accessTokenScopeSchema).min(1, FIELD_ERROR_CODE.REQUIRED),
    expiry: z.enum(ACCESS_TOKEN_EXPIRY),
    expiresOn: z.union([z.literal(''), z.iso.date()]),
  })
  .superRefine(refineCustomDate)
