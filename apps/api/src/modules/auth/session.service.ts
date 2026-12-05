import { randomUUID } from 'node:crypto'
import { Injectable } from '@nestjs/common'
import { PrismaService } from '@common/prisma'
import { REFRESH_TOKEN_TTL_MS } from './auth.constants'
import { generateRefreshToken, hashRefreshToken } from './auth.utils'

@Injectable()
export class SessionService {
  constructor(private readonly prisma: PrismaService) {}

  async open(userId: string): Promise<string> {
    const refreshToken = generateRefreshToken()

    await this.prisma.refreshToken.create({
      data: {
        userId,
        sessionId: randomUUID(),
        tokenHash: hashRefreshToken(refreshToken),
        expiresAt: new Date(Date.now() + REFRESH_TOKEN_TTL_MS),
      },
    })

    return refreshToken
  }
}
