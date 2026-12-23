import type { z } from 'zod'
import type { OAUTH_ERROR_CODE, OAUTH_PROVIDER } from '@/oauth/constants'
import type {
  oauthCallbackQuerySchema,
  oauthProvidersResponseSchema,
} from '@/oauth/schemas'

export type OAuthProvider = (typeof OAUTH_PROVIDER)[keyof typeof OAUTH_PROVIDER]

export type OAuthErrorCode = (typeof OAUTH_ERROR_CODE)[keyof typeof OAUTH_ERROR_CODE]

export type OAuthCallbackQuery = z.infer<typeof oauthCallbackQuerySchema>

export type OAuthProvidersResponse = z.infer<typeof oauthProvidersResponseSchema>
