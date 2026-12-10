import { Injectable } from '@nestjs/common'
import { JwtService } from '@nestjs/jwt'
import { verifyAccessToken } from '@modules/identity/auth'
import { SessionsService } from '@modules/identity/sessions'
import { UsersService } from '@modules/identity/users'
import type { AuthenticatedUser } from './realtime.types'
import { readTokenExpiry } from './realtime.utils'

@Injectable()
export class RealtimeAuthService {
  constructor(
    private readonly jwtService: JwtService,
    private readonly sessionsService: SessionsService,
    private readonly usersService: UsersService,
  ) {}

  async authenticate(token: unknown): Promise<AuthenticatedUser | null> {
    if (typeof token !== 'string' || token === '') return null

    const user = await verifyAccessToken(this.jwtService, token).catch(() => null)

    if (!user) return null

    const [isSessionOpen, account] = await Promise.all([
      this.sessionsService.isOpen(user.id, user.sessionId),
      this.usersService.findPublicById(user.id),
    ])

    if (!isSessionOpen || !account) return null

    return {
      user,
      name: account.name,
      expiresAt: readTokenExpiry(this.jwtService, token),
    }
  }
}
