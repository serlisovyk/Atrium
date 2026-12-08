import { Injectable, ServiceUnavailableException } from '@nestjs/common'
import type { HealthResponse } from '@atrium/shared'
import { PrismaService } from '@common/prisma'
import { RedisService } from '@common/redis'
import {
  DATABASE_UNAVAILABLE_MESSAGE,
  REDIS_UNAVAILABLE_MESSAGE,
  WELCOME_MESSAGE,
} from './system.constants'
import type { SystemHelloResponse } from './system.types'

@Injectable()
export class SystemService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
  ) {}

  hello(): SystemHelloResponse {
    return { message: WELCOME_MESSAGE }
  }

  async health(): Promise<HealthResponse> {
    const [isDatabaseUp, isRedisUp] = await Promise.all([
      this.prisma.isDatabaseUp(),
      this.redis.isUp(),
    ])

    if (!isDatabaseUp) {
      throw new ServiceUnavailableException(DATABASE_UNAVAILABLE_MESSAGE)
    }

    if (!isRedisUp) {
      throw new ServiceUnavailableException(REDIS_UNAVAILABLE_MESSAGE)
    }

    const timestamp = new Date().toISOString()

    return { status: 'ok', timestamp }
  }
}
