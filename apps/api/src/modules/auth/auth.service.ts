import { ConflictException, Injectable } from '@nestjs/common'
import { hash } from 'argon2'
import type { RegisterRequest, RegisterResponse } from '@atrium/shared'
import { isUniqueConstraintError, PrismaService } from '@common/prisma'
import { EMAIL_TAKEN_MESSAGE, PUBLIC_USER_SELECT } from './auth.constants'

@Injectable()
export class AuthService {
  constructor(private readonly prisma: PrismaService) {}

  async register({
    email,
    name,
    password,
  }: RegisterRequest): Promise<RegisterResponse> {
    const passwordHash = await hash(password)

    try {
      const user = await this.prisma.user.create({
        data: { email, name, passwordHash },
        select: PUBLIC_USER_SELECT,
      })

      return { user }
    } catch (error) {
      if (!isUniqueConstraintError(error)) throw error

      throw new ConflictException({
        message: EMAIL_TAKEN_MESSAGE,
        details: { email: EMAIL_TAKEN_MESSAGE },
      })
    }
  }
}
