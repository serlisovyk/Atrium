import { Injectable, type OnModuleDestroy } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { PrismaPg } from '@prisma/adapter-pg'
import { getEnv, type AppEnv } from '@common/config'
import { PrismaClient } from './generated/client'
import {
  DATABASE_CONNECTION_TIMEOUT_MS,
  DATABASE_QUERY_TIMEOUT_MS,
} from './prisma.constants'

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleDestroy {
  constructor(configService: ConfigService<AppEnv, true>) {
    const adapter = new PrismaPg({
      connectionString: getEnv(configService, 'database.DATABASE_URL'),
      connectionTimeoutMillis: DATABASE_CONNECTION_TIMEOUT_MS,
      query_timeout: DATABASE_QUERY_TIMEOUT_MS,
    })

    super({ adapter })
  }

  async isDatabaseUp(): Promise<boolean> {
    try {
      await this.$queryRaw`SELECT 1`

      return true
    } catch {
      return false
    }
  }

  async onModuleDestroy(): Promise<void> {
    await this.$disconnect()
  }
}
