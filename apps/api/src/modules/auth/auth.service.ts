import { ConflictException, Injectable, UnauthorizedException } from '@nestjs/common'
import { JwtService } from '@nestjs/jwt'
import { hash, verify } from 'argon2'
import {
  ERROR_CODE,
  type AuthResponse,
  type LoginRequest,
  type MeResponse,
  type RegisterRequest,
} from '@atrium/shared'
import { isUniqueConstraintError, PrismaService } from '@common/prisma'
import {
  DUMMY_PASSWORD,
  EMAIL_TAKEN_MESSAGE,
  INVALID_CREDENTIALS_MESSAGE,
  PUBLIC_USER_SELECT,
  UNAUTHORIZED_MESSAGE,
} from './auth.constants'
import type { AuthUser } from './auth.types'

@Injectable()
export class AuthService {
  private readonly dummyPasswordHash = hash(DUMMY_PASSWORD)

  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
  ) {}

  async register({ email, name, password }: RegisterRequest): Promise<AuthResponse> {
    const passwordHash = await hash(password)

    try {
      const user = await this.prisma.user.create({
        data: { email, name, passwordHash },
        select: PUBLIC_USER_SELECT,
      })

      const accessToken = await this.signAccessToken(user.id)

      return { accessToken, user }
    } catch (error) {
      if (!isUniqueConstraintError(error)) throw error

      throw new ConflictException({
        message: EMAIL_TAKEN_MESSAGE,
        details: { email: EMAIL_TAKEN_MESSAGE },
      })
    }
  }

  async login({ email, password }: LoginRequest): Promise<AuthResponse> {
    const storedUser = await this.prisma.user.findUnique({ where: { email } })

    const passwordHash = storedUser?.passwordHash ?? (await this.dummyPasswordHash)

    const isPasswordValid = await verify(passwordHash, password)

    if (!storedUser || !isPasswordValid) {
      throw new UnauthorizedException({
        message: INVALID_CREDENTIALS_MESSAGE,
        code: ERROR_CODE.INVALID_CREDENTIALS,
      })
    }

    const { id, name } = storedUser

    const accessToken = await this.signAccessToken(id)

    const user = { id, email, name }

    return { accessToken, user }
  }

  async me({ id }: AuthUser): Promise<MeResponse> {
    const user = await this.prisma.user.findUnique({
      where: { id },
      select: PUBLIC_USER_SELECT,
    })

    if (!user) throw new UnauthorizedException(UNAUTHORIZED_MESSAGE)

    return { user }
  }

  private signAccessToken(userId: string): Promise<string> {
    return this.jwtService.signAsync({ sub: userId })
  }
}
