import { Injectable } from '@nestjs/common'
import { JwtService } from '@nestjs/jwt'
import { verifyAccessToken, type AuthUser } from '@modules/auth'
import { SessionsService } from '@modules/sessions'
import { UsersService } from '@modules/users'

@Injectable()
export class RealtimeAuthService {
  constructor(
    private readonly jwtService: JwtService,
    private readonly sessionsService: SessionsService,
    private readonly usersService: UsersService,
  ) {}

  async authenticate(token: unknown): Promise<AuthUser | null> {
    if (typeof token !== 'string' || token === '') return null

    const user = await verifyAccessToken(this.jwtService, token).catch(() => null)

    if (!user) return null

    const [isSessionOpen, account] = await Promise.all([
      this.sessionsService.isOpen(user.id, user.sessionId),
      this.usersService.findPublicById(user.id),
    ])

    return isSessionOpen && account ? user : null
  }
}
