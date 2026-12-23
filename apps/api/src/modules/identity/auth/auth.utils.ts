import { UnauthorizedException } from '@nestjs/common'
import type { JwtService } from '@nestjs/jwt'
import { UNAUTHORIZED_MESSAGE } from '@modules/identity/sessions'
import { MS_PER_SECOND } from '@shared/constants'
import { accessTokenPayloadSchema } from './auth.schema'
import { BEARER_TOKEN_PATTERN, LOGIN_EMAIL_KEY_PREFIX } from './auth.constants'
import type { AccessTokenClaims, AuthRequest, AuthUser } from './auth.types'

export function getCurrentUser({ user }: AuthRequest): AuthUser {
  if (!user) throw new UnauthorizedException(UNAUTHORIZED_MESSAGE)

  return user
}

export function toAccessTokenClaims(payload: unknown): AccessTokenClaims {
  const parsedPayload = accessTokenPayloadSchema.safeParse(payload)

  if (!parsedPayload.success) {
    throw new UnauthorizedException(UNAUTHORIZED_MESSAGE)
  }

  const { sub, sid, exp = 0 } = parsedPayload.data

  return { user: { id: sub, sessionId: sid }, expiresAt: exp * MS_PER_SECOND }
}

export async function readAccessToken(
  jwtService: JwtService,
  token: string,
): Promise<AccessTokenClaims> {
  try {
    const payload = await jwtService.verifyAsync<object>(token)

    return toAccessTokenClaims(payload)
  } catch {
    throw new UnauthorizedException(UNAUTHORIZED_MESSAGE)
  }
}

export function toLoginEmailKey(email: string) {
  return `${LOGIN_EMAIL_KEY_PREFIX}${email}`
}

export function toBearerToken(
  authorization: string | string[] | undefined,
): string | undefined {
  if (typeof authorization !== 'string') return

  return BEARER_TOKEN_PATTERN.exec(authorization)?.[1]
}

export function readBearerToken({ headers }: AuthRequest): string | null {
  return toBearerToken(headers.authorization) ?? null
}
