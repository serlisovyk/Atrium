import { Injectable, type OnModuleDestroy } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { PrismaPg } from '@prisma/adapter-pg'
import type { AppEnv } from '@common/config'
import { PrismaClient } from './generated/client'
import { getPrismaConfig } from './prisma.config'

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleDestroy {
  constructor(configService: ConfigService<AppEnv, true>) {
    const adapter = new PrismaPg(getPrismaConfig(configService))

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
