import { z } from 'zod'
import { OAUTH_CALLBACK_VALUE_MAX_LENGTH, OAUTH_PROVIDER } from '@/oauth/constants'

const callbackValueSchema = z
  .string()
  .min(1)
  .max(OAUTH_CALLBACK_VALUE_MAX_LENGTH)
  .optional()
  .catch(undefined)

export const oauthParamsSchema = z.object({
  provider: z.enum(OAUTH_PROVIDER),
})

export const oauthProvidersResponseSchema = z.object({
  items: z.array(z.enum(OAUTH_PROVIDER)),
})

export const oauthCallbackQuerySchema = z.object({
  code: callbackValueSchema,
  state: callbackValueSchema,
  error: callbackValueSchema,
})
