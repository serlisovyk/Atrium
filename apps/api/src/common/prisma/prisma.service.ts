import { AsyncLocalStorage } from 'node:async_hooks'
import { Injectable, type OnModuleDestroy } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { PrismaPg } from '@prisma/adapter-pg'
import { getEnv, type AppEnv } from '@common/config'
import { PrismaClient, type Prisma } from './generated/client'
import {
  DATABASE_CONNECTION_TIMEOUT_MS,
  DATABASE_QUERY_TIMEOUT_MS,
} from './prisma.constants'

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleDestroy {
  private readonly transactions = new AsyncLocalStorage<Prisma.TransactionClient>()

  private readonly base: Prisma.TransactionClient = this

  constructor(configService: ConfigService<AppEnv, true>) {
    const adapter = new PrismaPg({
      connectionString: getEnv(configService, 'database.url'),
      connectionTimeoutMillis: DATABASE_CONNECTION_TIMEOUT_MS,
      query_timeout: DATABASE_QUERY_TIMEOUT_MS,
    })

    super({ adapter })
  }

  get db(): Prisma.TransactionClient {
    return this.transactions.getStore() ?? this.base
  }

  runTransaction<Result>(run: () => Promise<Result>): Promise<Result> {
    if (this.transactions.getStore()) return run()

    return this.$transaction((transaction) =>
      this.transactions.run(transaction, run),
    )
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
