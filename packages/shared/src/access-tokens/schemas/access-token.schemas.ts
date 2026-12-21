import { z } from 'zod'
import { pageMetaSchema } from '@/pagination/schemas'
import {
  ACCESS_TOKEN_NAME_MAX_LENGTH,
  ACCESS_TOKEN_NAME_MIN_LENGTH,
  ACCESS_TOKEN_SCOPE,
} from '../constants'

export const accessTokenScopeSchema = z.enum(ACCESS_TOKEN_SCOPE)

const futureDateSchema = z.iso
  .datetime()
  .refine((value) => new Date(value).getTime() > Date.now())

export const createAccessTokenRequestSchema = z.object({
  name: z
    .string()
    .trim()
    .min(ACCESS_TOKEN_NAME_MIN_LENGTH)
    .max(ACCESS_TOKEN_NAME_MAX_LENGTH),
  scopes: z
    .array(accessTokenScopeSchema)
    .min(1)
    .refine((scopes) => new Set(scopes).size === scopes.length),
  expiresAt: futureDateSchema.nullable(),
})

export const accessTokenParamsSchema = z.object({ id: z.uuid() })

export const accessTokenSchema = z.object({
  id: z.uuid(),
  name: z.string(),
  prefix: z.string(),
  scopes: z.array(accessTokenScopeSchema),
  expiresAt: z.iso.datetime().nullable(),
  lastUsedAt: z.iso.datetime().nullable(),
  revokedAt: z.iso.datetime().nullable(),
  createdAt: z.iso.datetime(),
})

export const createAccessTokenResponseSchema = z.object({
  token: z.string().min(1),
  accessToken: accessTokenSchema,
})

export const accessTokensResponseSchema = pageMetaSchema.extend({
  accessTokens: z.array(accessTokenSchema),
})
