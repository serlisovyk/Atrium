import { z } from 'zod'
import { OAUTH_COOKIE_NAME } from './oauth.constants'

export const oauthFlowCookieSchema = z.object({
  [OAUTH_COOKIE_NAME]: z.object({
    state: z.string().min(1),
    codeVerifier: z.string().min(1),
  }),
})

export const oauthTokenSchema = z.object({ access_token: z.string().min(1) })
