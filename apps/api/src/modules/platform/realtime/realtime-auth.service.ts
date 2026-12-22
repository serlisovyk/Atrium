import { Injectable } from '@nestjs/common'
import { JwtService } from '@nestjs/jwt'
import { readAccessToken } from '@modules/identity/auth'
import { SessionsService } from '@modules/identity/sessions'
import { UsersService } from '@modules/identity/users'
import type { AuthenticatedUser } from './realtime.types'

@Injectable()
export class RealtimeAuthService {
  constructor(
    private readonly jwtService: JwtService,
    private readonly sessionsService: SessionsService,
    private readonly usersService: UsersService,
  ) {}

  async authenticate(token: unknown): Promise<AuthenticatedUser | null> {
    if (typeof token !== 'string' || token === '') return null

    const claims = await readAccessToken(this.jwtService, token).catch(() => null)

    if (!claims) return null

    const { user, expiresAt } = claims

    const [isSessionOpen, account] = await Promise.all([
      this.sessionsService.isOpen(user.id, user.sessionId),
      this.usersService.findPublicById(user.id),
    ])

    if (!isSessionOpen || !account) return null

    const { name, avatarUrl } = account

    return { user, name, avatarUrl, expiresAt }
  }
}
