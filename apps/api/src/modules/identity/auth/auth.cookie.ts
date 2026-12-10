import type { Request, Response } from 'express'
import { REFRESH_TOKEN_TTL_MS } from '@modules/identity/sessions'
import { refreshCookieSchema } from './auth.schema'
import { REFRESH_COOKIE_NAME, REFRESH_COOKIE_PATH } from './auth.constants'

function getRefreshCookieOptions(isSecure: boolean) {
  return {
    httpOnly: true,
    sameSite: 'strict',
    secure: isSecure,
    path: REFRESH_COOKIE_PATH,
  } as const
}

export function setRefreshCookie(
  response: Response,
  refreshToken: string,
  isSecure: boolean,
): void {
  response.cookie(REFRESH_COOKIE_NAME, refreshToken, {
    ...getRefreshCookieOptions(isSecure),
    maxAge: REFRESH_TOKEN_TTL_MS,
  })
}

export function clearRefreshCookie(response: Response, isSecure: boolean): void {
  response.clearCookie(REFRESH_COOKIE_NAME, getRefreshCookieOptions(isSecure))
}

export function readRefreshToken({ cookies }: Request): string | undefined {
  const { data } = refreshCookieSchema.safeParse(cookies)

  return data?.[REFRESH_COOKIE_NAME]
}
