import { Injectable, UnauthorizedException } from '@nestjs/common'
import { JwtService } from '@nestjs/jwt'
import { hash } from 'argon2'
import {
  ERROR_CODE,
  type LoginRequest,
  type MeResponse,
  type RegisterRequest,
  type User,
} from '@atrium/shared'
import {
  SessionsService,
  UNAUTHORIZED_MESSAGE,
  type SessionToken,
} from '@modules/identity/sessions'
import {
  PasswordsService,
  ServerAdminsService,
  UsersService,
} from '@modules/identity/users'
import { FailureLimiter } from '@common/failure-limiter'
import { isForeignKeyError } from '@common/prisma'
import { toLoginEmailKey } from './auth.utils'
import {
  INVALID_CREDENTIALS_MESSAGE,
  LOGIN_EMAIL_FAILURE_LIMIT,
} from './auth.constants'
import type { AuthResult, AuthUser } from './auth.types'

@Injectable()
export class AuthService {
  constructor(
    private readonly usersService: UsersService,
    private readonly serverAdminsService: ServerAdminsService,
    private readonly jwtService: JwtService,
    private readonly sessionsService: SessionsService,
    private readonly failureLimiter: FailureLimiter,
    private readonly passwordsService: PasswordsService,
  ) {}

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

    const credentials = await this.usersService.findByEmail(email)

    const passwordHash = credentials?.passwordHash ?? null

    const isPasswordValid = await this.passwordsService.matches(
      passwordHash,
      password,
    )

    if (!credentials || credentials.isBanned || !isPasswordValid) {
      await this.failureLimiter.recordFailure(failureKey, LOGIN_EMAIL_FAILURE_LIMIT)

      throw this.createCredentialsException()
    }

    await this.failureLimiter.clear(failureKey)

    const { user } = credentials

    const session = await this.openOfLogin(user.id)

    return this.buildResult(user, session)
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

    const isServerAdmin = this.serverAdminsService.isServerAdmin(user.email)

    return { user, isServerAdmin }
  }

  private async openOfLogin(userId: string): Promise<SessionToken> {
    try {
      return await this.sessionsService.open(userId)
    } catch (error) {
      if (!isForeignKeyError(error)) throw error

      throw this.createCredentialsException()
    }
  }

  private createCredentialsException() {
    return new UnauthorizedException({
      message: INVALID_CREDENTIALS_MESSAGE,
      code: ERROR_CODE.INVALID_CREDENTIALS,
    })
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
