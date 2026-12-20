import { z } from 'zod'
import { REFRESH_COOKIE_NAME, REFRESH_TOKEN_MAX_LENGTH } from './auth.constants'

export const accessTokenPayloadSchema = z.object({
  sub: z.uuid(),
  sid: z.uuid(),
  exp: z.number().optional(),
})

export const refreshCookieSchema = z.object({
  [REFRESH_COOKIE_NAME]: z.string().min(1).max(REFRESH_TOKEN_MAX_LENGTH),
})
