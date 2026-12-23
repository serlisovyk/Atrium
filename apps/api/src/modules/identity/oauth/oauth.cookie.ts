import type { Request, Response } from 'express'
import { oauthFlowCookieSchema } from './oauth.schema'
import {
  OAUTH_COOKIE_MAX_AGE_MS,
  OAUTH_COOKIE_NAME,
  OAUTH_PATH,
} from './oauth.constants'
import type { OAuthFlow } from './oauth.types'

function getOAuthCookieOptions(isSecure: boolean) {
  return {
    httpOnly: true,
    sameSite: 'lax',
    secure: isSecure,
    path: OAUTH_PATH,
  } as const
}

export function setOAuthFlowCookie(
  response: Response,
  flow: OAuthFlow,
  isSecure: boolean,
): void {
  response.cookie(OAUTH_COOKIE_NAME, flow, {
    ...getOAuthCookieOptions(isSecure),
    maxAge: OAUTH_COOKIE_MAX_AGE_MS,
  })
}

export function clearOAuthFlowCookie(response: Response, isSecure: boolean): void {
  response.clearCookie(OAUTH_COOKIE_NAME, getOAuthCookieOptions(isSecure))
}

export function readOAuthFlow({ cookies }: Request): OAuthFlow | null {
  const { data } = oauthFlowCookieSchema.safeParse(cookies)

  return data?.[OAUTH_COOKIE_NAME] ?? null
}
