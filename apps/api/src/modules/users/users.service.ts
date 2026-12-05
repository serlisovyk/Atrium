import { ConflictException, Injectable } from '@nestjs/common'
import { FIELD_ERROR_CODE, type User } from '@atrium/shared'
import { isUniqueConstraintError, PrismaService } from '@common/prisma'
import { EMAIL_TAKEN_MESSAGE, PUBLIC_USER_SELECT } from './users.constants'
import type { NewUser } from './users.types'

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  async create(data: NewUser): Promise<User> {
    try {
      return await this.prisma.user.create({ data, select: PUBLIC_USER_SELECT })
    } catch (error) {
      if (!isUniqueConstraintError(error)) throw error

      throw new ConflictException({
        message: EMAIL_TAKEN_MESSAGE,
        details: { email: FIELD_ERROR_CODE.EMAIL_TAKEN },
      })
    }
  }

  findByEmail(email: string) {
    return this.prisma.user.findUnique({ where: { email } })
  }

  findPublicById(id: string): Promise<User | null> {
    return this.prisma.user.findUnique({
      where: { id },
      select: PUBLIC_USER_SELECT,
    })
  }
}
