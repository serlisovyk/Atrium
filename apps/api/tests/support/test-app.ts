import type { Writable } from 'node:stream'
import type { INestApplication, Type } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { JwtService } from '@nestjs/jwt'
import type { NestExpressApplication } from '@nestjs/platform-express'
import { Test } from '@nestjs/testing'
import type { App } from 'supertest/types'
import { AppModule } from '@app/module'
import { FAILURE_KEY_PREFIX } from '@common/failure-limiter'
import { LOG_STREAM } from '@common/logger'
import { PrismaService } from '@common/prisma'
import { COUNTER_KEY_PREFIX, RedisService } from '@common/redis'
import { THROTTLER_KEY_PREFIX } from '@common/throttler'
import { setupApp } from '@shared/setup'
import { fakePrisma } from './fake-prisma'
import { fakeRedis } from './fake-redis'
import { createDiscardStream } from './log-capture'
import { withoutQueues } from './queues'

interface TestAppOptions {
  config?: Record<string, unknown>
  controllers?: Type[]
  hasFakeDatabase?: boolean
  logStream?: Writable
}

export interface TestApp {
  app: INestApplication
  server: App
  jwtService: JwtService
}

export function resetRateLimits(): void {
  fakeRedis.flush(`${COUNTER_KEY_PREFIX}${THROTTLER_KEY_PREFIX}`)
}

export function resetFailureLimits(): void {
  fakeRedis.flush(`${COUNTER_KEY_PREFIX}${FAILURE_KEY_PREFIX}`)
}

function createBuilder(options: TestAppOptions) {
  const { controllers, hasFakeDatabase = true } = options

  const builder = withoutQueues(
    Test.createTestingModule({ imports: [AppModule], controllers }),
  )

  if (hasFakeDatabase) builder.overrideProvider(PrismaService).useValue(fakePrisma)

  builder
    .overrideProvider(LOG_STREAM)
    .useValue(options.logStream ?? createDiscardStream())

  return builder.overrideProvider(RedisService).useValue(fakeRedis)
}

export async function createTestApp(options: TestAppOptions = {}): Promise<TestApp> {
  const builder = createBuilder(options)

  if (options.config) {
    const baseConfig = (await createBuilder(options).compile()).get(ConfigService)

    const { config } = options

    builder.overrideProvider(ConfigService).useValue({
      get: (key: string): unknown => {
        if (key in config) return config[key]

        return baseConfig.get(key)
      },
    })
  }

  const moduleRef = await builder.compile()

  const app = moduleRef.createNestApplication<NestExpressApplication>()
  app.useLogger(false)
  setupApp(app)
  await app.listen(0, '127.0.0.1')

  return {
    app,
    server: app.getHttpServer() as App,
    jwtService: app.get(JwtService, { strict: false }),
  }
}
