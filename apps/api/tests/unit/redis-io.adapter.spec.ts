import { ConfigService } from '@nestjs/config'
import { Test } from '@nestjs/testing'
import { afterEach, describe, expect, test } from 'vitest'
import { RedisIoAdapter } from '@modules/realtime'
import { validateEnv, type AppEnv } from '@common/config'
import { RedisService } from '@common/redis'

const UNREACHABLE_REDIS_URL = 'redis://localhost:1'

const OBSERVATION_MS = 4000

const rejections: unknown[] = []

function remember(reason: unknown) {
  rejections.push(reason)
}

afterEach(() => {
  process.off('unhandledRejection', remember)
  rejections.length = 0
})

describe('RedisIoAdapter', () => {
  test('leaves no unhandled rejection while Redis is unreachable', async () => {
    process.on('unhandledRejection', remember)

    const config = new ConfigService<AppEnv, true>(
      validateEnv({
        DATABASE_URL: 'postgresql://atrium:atrium@localhost:5432/atrium',
        REDIS_URL: UNREACHABLE_REDIS_URL,
        WEB_URL: 'http://localhost:5173',
        JWT_ACCESS_SECRET: 'test-access-secret-of-at-least-32-chars',
      }),
    )
    const moduleRef = await Test.createTestingModule({
      providers: [RedisService, { provide: ConfigService, useValue: config }],
    }).compile()
    const context = await moduleRef.init()
    const adapter = new RedisIoAdapter(context)
    const server = adapter.createIOServer(0)

    await new Promise((resolve) => setTimeout(resolve, OBSERVATION_MS))

    await adapter.close(server)
    await context.close()

    expect(rejections).toEqual([])
  })
})
