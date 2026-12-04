import { Injectable, ServiceUnavailableException } from '@nestjs/common'
import type { HealthResponse } from '@atrium/shared'
import { PrismaService } from '@common/prisma'
import { DATABASE_UNAVAILABLE_MESSAGE, WELCOME_MESSAGE } from './system.constants'
import type { SystemHelloResponse } from './system.types'

@Injectable()
export class SystemService {
  constructor(private readonly prisma: PrismaService) {}

  hello(): SystemHelloResponse {
    return { message: WELCOME_MESSAGE }
  }

  async health(): Promise<HealthResponse> {
    const isDatabaseUp = await this.prisma.isDatabaseUp()

    if (!isDatabaseUp) {
      throw new ServiceUnavailableException(DATABASE_UNAVAILABLE_MESSAGE)
    }

    const timestamp = new Date().toISOString()

    return { status: 'ok', timestamp }
  }
}
