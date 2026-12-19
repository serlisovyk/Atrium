import { UnauthorizedException } from '@nestjs/common'
import type { JwtService } from '@nestjs/jwt'
import { UNAUTHORIZED_MESSAGE } from '@modules/identity/sessions'
import { accessTokenPayloadSchema } from './auth.schema'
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
  return `login-email:${email}`
}
