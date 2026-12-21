import type { z } from 'zod'
import type {
  accessTokenSchema,
  accessTokenScopeSchema,
  accessTokensResponseSchema,
  createAccessTokenRequestSchema,
  createAccessTokenResponseSchema,
} from '@/access-tokens/schemas'

export type AccessTokenScope = z.infer<typeof accessTokenScopeSchema>

export type AccessToken = z.infer<typeof accessTokenSchema>

export type AccessTokensResponse = z.infer<typeof accessTokensResponseSchema>

export type CreateAccessTokenRequest = z.infer<typeof createAccessTokenRequestSchema>

export type CreateAccessTokenResponse = z.infer<
  typeof createAccessTokenResponseSchema
>
