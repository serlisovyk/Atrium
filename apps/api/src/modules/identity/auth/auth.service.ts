import { Injectable, UnauthorizedException } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { JwtService } from '@nestjs/jwt'
import { hash, verify } from 'argon2'
import {
  ERROR_CODE,
  type LoginRequest,
  type MeResponse,
  type RegisterRequest,
  type User,
} from '@atrium/shared'
import { SessionsService, type SessionToken } from '@modules/identity/sessions'
import { UsersService } from '@modules/identity/users'
import { getEnv, type AppEnv } from '@common/config'
import { FailureLimiter } from '@common/failure-limiter'
import { UNAUTHORIZED_MESSAGE } from '@shared/constants'
import { isServerAdminEmail } from '@shared/utils'
import { toLoginEmailKey } from './auth.utils'
import {
  DUMMY_PASSWORD,
  INVALID_CREDENTIALS_MESSAGE,
  LOGIN_EMAIL_FAILURE_LIMIT,
} from './auth.constants'
import type { AuthResult, AuthUser } from './auth.types'

@Injectable()
export class AuthService {
  private readonly dummyPasswordHash = hash(DUMMY_PASSWORD)

  private readonly adminEmail: string | null

  constructor(
    configService: ConfigService<AppEnv, true>,
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
    private readonly sessionsService: SessionsService,
    private readonly failureLimiter: FailureLimiter,
  ) {
    this.adminEmail = getEnv(configService, 'auth.adminEmail')
  }

  async register(request: RegisterRequest): Promise<AuthResult> {
    const { email, name, password } = request

    const passwordHash = await hash(password)

    const user = await this.usersService.create({ email, name, passwordHash })

    const session = await this.sessionsService.open(user.id)

    return this.buildResult(user, session)
  }

  async login(request: LoginRequest): Promise<AuthResult> {
    const { email, password } = request

    const failureKey = toLoginEmailKey(email)

    await this.failureLimiter.assertBelowLimit(failureKey, LOGIN_EMAIL_FAILURE_LIMIT)

    const storedUser = await this.usersService.findByEmail(email)

    const passwordHash = storedUser?.passwordHash ?? (await this.dummyPasswordHash)

    const isPasswordValid = await verify(passwordHash, password)

    const isBanned = Boolean(storedUser?.bannedAt)

    if (!storedUser || isBanned || !isPasswordValid) {
      await this.failureLimiter.recordFailure(failureKey, LOGIN_EMAIL_FAILURE_LIMIT)

      throw new UnauthorizedException({
        message: INVALID_CREDENTIALS_MESSAGE,
        code: ERROR_CODE.INVALID_CREDENTIALS,
      })
    }

    await this.failureLimiter.clear(failureKey)

    const { id, name, language, theme } = storedUser
    const { textSize, highContrast, underlineLinks, reduceMotion } = storedUser

    const session = await this.sessionsService.open(id)

    return this.buildResult(
      {
        id,
        email,
        name,
        language,
        theme,
        textSize,
        highContrast,
        underlineLinks,
        reduceMotion,
      },
      session,
    )
  }

  async refresh(refreshToken: string | undefined): Promise<AuthResult> {
    if (!refreshToken) throw new UnauthorizedException(UNAUTHORIZED_MESSAGE)

    const session = await this.sessionsService.rotate(refreshToken)

    const user = await this.usersService.findPublicById(session.userId)

    if (!user) {
      await this.sessionsService.closeAll(session.userId)

      throw new UnauthorizedException(UNAUTHORIZED_MESSAGE)
    }

    return this.buildResult(user, session)
  }

  async logout(refreshToken: string | undefined): Promise<void> {
    if (!refreshToken) return

    await this.sessionsService.close(refreshToken)
  }

  async me({ id }: AuthUser): Promise<MeResponse> {
    const user = await this.usersService.findPublicById(id)

    if (!user) throw new UnauthorizedException(UNAUTHORIZED_MESSAGE)

    const isServerAdmin = isServerAdminEmail(this.adminEmail, user.email)

    return { user, isServerAdmin }
  }

  private async buildResult(user: User, session: SessionToken): Promise<AuthResult> {
    const { sessionId, refreshToken } = session

    const accessToken = await this.jwtService.signAsync({
      sub: user.id,
      sid: sessionId,
    })

    return { accessToken, refreshToken, user }
  }
}
