import type { Server } from 'node:http'
import type { Writable } from 'node:stream'
import type { INestApplication, Type } from '@nestjs/common'
import { JwtService } from '@nestjs/jwt'
import type { NestExpressApplication } from '@nestjs/platform-express'
import { Test } from '@nestjs/testing'
import { AppModule } from '@app/module'
import { FAILURE_KEY_PREFIX } from '@common/failure-limiter'
import { LOG_STREAM } from '@common/logger'
import { PrismaService } from '@common/prisma'
import { COUNTER_KEY_PREFIX, RedisService } from '@common/redis'
import { StorageService } from '@common/storage'
import { THROTTLER_KEY_PREFIX } from '@common/throttler'
import { setupApp } from '@shared/setup'
import { readHttpServer } from '@tests/support/app/read-http-server'
import { fakePrisma } from '@tests/support/fake-prisma'
import { fakeRedis } from '@tests/support/fakes/fake-redis'
import { fakeStorage } from '@tests/support/fakes/fake-storage'
import { createApiClient, type ApiClient } from '@tests/support/http/api-client'
import { createDiscardStream } from './log-capture'
import { overrideConfig } from './override-config'
import { withoutQueues } from './queues'

interface TestAppOptions {
  adminEmails?: string[]
  config?: Record<string, unknown>
  controllers?: Type[]
  hasFakeDatabase?: boolean
  logStream?: Writable
}

export interface TestApp {
  app: INestApplication
  server: Server
  jwtService: JwtService
  api: ApiClient
}

export function resetFakeRateLimits(): void {
  fakeRedis.flush(`${COUNTER_KEY_PREFIX}${THROTTLER_KEY_PREFIX}`)
}

export function resetFakeFailureLimits(): void {
  fakeRedis.flush(`${COUNTER_KEY_PREFIX}${FAILURE_KEY_PREFIX}`)
}

function createBuilder(options: TestAppOptions) {
  const { controllers, hasFakeDatabase = true } = options

  const builder = withoutQueues(
    Test.createTestingModule({ imports: [AppModule], controllers }),
  )

  if (hasFakeDatabase) builder.overrideProvider(PrismaService).useValue(fakePrisma)

  builder.overrideProvider(StorageService).useValue(fakeStorage)

  builder
    .overrideProvider(LOG_STREAM)
    .useValue(options.logStream ?? createDiscardStream())

  return builder.overrideProvider(RedisService).useValue(fakeRedis)
}

export async function createTestApp(options: TestAppOptions = {}): Promise<TestApp> {
  const builder = createBuilder(options)

  const { adminEmails } = options

  const config = adminEmails
    ? { 'auth.adminEmails': adminEmails, ...options.config }
    : options.config

  if (config) await overrideConfig(builder, createBuilder(options), config)

  const moduleRef = await builder.compile()

  const app = moduleRef.createNestApplication<NestExpressApplication>()
  app.useLogger(false)
  setupApp(app)
  await app.listen(0, '127.0.0.1')

  const server = readHttpServer(app)
  const jwtService = app.get(JwtService, { strict: false })

  return { app, server, jwtService, api: createApiClient(server, jwtService) }
}
