import { UnauthorizedException } from '@nestjs/common'
import type { JwtService } from '@nestjs/jwt'
import { UNAUTHORIZED_MESSAGE } from '@modules/identity/sessions'
import { accessTokenPayloadSchema } from './auth.schema'
import { BEARER_TOKEN_PATTERN, LOGIN_EMAIL_KEY_PREFIX } from './auth.constants'
import type { AuthRequest, AuthUser } from './auth.types'

export function getCurrentUser({ user }: AuthRequest): AuthUser {
  if (!user) throw new UnauthorizedException(UNAUTHORIZED_MESSAGE)

  return user
}

export async function verifyAccessToken(
  jwtService: JwtService,
  token: string,
): Promise<AuthUser> {
  try {
    const payload = await jwtService.verifyAsync<object>(token)

    const { sub, sid } = accessTokenPayloadSchema.parse(payload)

    return { id: sub, sessionId: sid }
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
