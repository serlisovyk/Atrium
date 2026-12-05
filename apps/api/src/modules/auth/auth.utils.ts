import { UnauthorizedException } from '@nestjs/common'
import { UNAUTHORIZED_MESSAGE } from './auth.constants'
import type { AuthRequest, AuthUser } from './auth.types'

export function getCurrentUser({ user }: AuthRequest): AuthUser {
  if (!user) throw new UnauthorizedException(UNAUTHORIZED_MESSAGE)

  return user
}
