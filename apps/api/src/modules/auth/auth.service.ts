import { Injectable, UnauthorizedException } from '@nestjs/common'
import { JwtService } from '@nestjs/jwt'
import { hash, verify } from 'argon2'
import {
  ERROR_CODE,
  type LoginRequest,
  type MeResponse,
  type RegisterRequest,
  type User,
} from '@atrium/shared'
import { UsersService } from '@modules/users'
import {
  DUMMY_PASSWORD,
  INVALID_CREDENTIALS_MESSAGE,
  UNAUTHORIZED_MESSAGE,
} from './auth.constants'
import type { AuthResult, AuthUser } from './auth.types'
import { SessionService } from './session.service'

@Injectable()
export class AuthService {
  private readonly dummyPasswordHash = hash(DUMMY_PASSWORD)

  constructor(
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
    private readonly sessionService: SessionService,
  ) {}

  async register({ email, name, password }: RegisterRequest): Promise<AuthResult> {
    const passwordHash = await hash(password)

    const user = await this.usersService.create({ email, name, passwordHash })

    return this.openSession(user)
  }

  async login({ email, password }: LoginRequest): Promise<AuthResult> {
    const storedUser = await this.usersService.findByEmail(email)

    const passwordHash = storedUser?.passwordHash ?? (await this.dummyPasswordHash)

    const isPasswordValid = await verify(passwordHash, password)

    if (!storedUser || !isPasswordValid) {
      throw new UnauthorizedException({
        message: INVALID_CREDENTIALS_MESSAGE,
        code: ERROR_CODE.INVALID_CREDENTIALS,
      })
    }

    const { id, name } = storedUser

    return this.openSession({ id, email, name })
  }

  async refresh(refreshToken: string | undefined): Promise<AuthResult> {
    if (!refreshToken) throw new UnauthorizedException(UNAUTHORIZED_MESSAGE)

    const session = await this.sessionService.rotate(refreshToken)

    const user = await this.usersService.findPublicById(session.userId)

    if (!user) throw new UnauthorizedException(UNAUTHORIZED_MESSAGE)

    const accessToken = await this.jwtService.signAsync({ sub: user.id })

    return { accessToken, refreshToken: session.refreshToken, user }
  }

  async logout(refreshToken: string | undefined): Promise<void> {
    if (!refreshToken) return

    await this.sessionService.close(refreshToken)
  }

  async me({ id }: AuthUser): Promise<MeResponse> {
    const user = await this.usersService.findPublicById(id)

    if (!user) throw new UnauthorizedException(UNAUTHORIZED_MESSAGE)

    return { user }
  }

  private async openSession(user: User): Promise<AuthResult> {
    const [accessToken, refreshToken] = await Promise.all([
      this.jwtService.signAsync({ sub: user.id }),
      this.sessionService.open(user.id),
    ])

    return { accessToken, refreshToken, user }
  }
}
