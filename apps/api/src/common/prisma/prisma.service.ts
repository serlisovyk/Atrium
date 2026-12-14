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
export class PrismaService implements OnModuleDestroy {
  private readonly client: PrismaClient

  private readonly transactions = new AsyncLocalStorage<Prisma.TransactionClient>()

  constructor(configService: ConfigService<AppEnv, true>) {
    const adapter = new PrismaPg({
      connectionString: getEnv(configService, 'database.url'),
      connectionTimeoutMillis: DATABASE_CONNECTION_TIMEOUT_MS,
      query_timeout: DATABASE_QUERY_TIMEOUT_MS,
    })

    this.client = new PrismaClient({ adapter })
  }

  get db(): Prisma.TransactionClient {
    return this.transactions.getStore() ?? this.client
  }

  runTransaction<Result>(run: () => Promise<Result>): Promise<Result> {
    if (this.transactions.getStore()) return run()

    return this.client.$transaction((transaction) =>
      this.transactions.run(transaction, run),
    )
  }

  async isDatabaseUp(): Promise<boolean> {
    try {
      await this.client.$queryRaw`SELECT 1`

      return true
    } catch {
      return false
    }
  }

  async onModuleDestroy(): Promise<void> {
    await this.client.$disconnect()
  }
}
