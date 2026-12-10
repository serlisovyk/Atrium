import { ConfigService } from '@nestjs/config'
import { Test } from '@nestjs/testing'
import { describe, expect, test } from 'vitest'
import { validateEnv, type AppEnv } from '@common/config'
import { RedisIoAdapter, RedisService } from '@common/redis'
import { setupSocketAdapter } from '@shared/setup'

describe('setupSocketAdapter', () => {
  test('sets the Redis adapter as the WebSocket adapter of the app', async () => {
    const config = new ConfigService<AppEnv, true>(
      validateEnv({
        DATABASE_URL: 'postgresql://atrium:atrium@localhost:5432/atrium',
        REDIS_URL: 'redis://localhost:1',
        WEB_URL: 'http://localhost:5173',
        JWT_ACCESS_SECRET: 'test-access-secret-of-at-least-32-chars',
      }),
    )
    const moduleRef = await Test.createTestingModule({
      providers: [RedisService, { provide: ConfigService, useValue: config }],
    }).compile()
    const app = moduleRef.createNestApplication()
    const adapters: unknown[] = []

    app.useWebSocketAdapter = (adapter) => {
      adapters.push(adapter)

      return app
    }

    setupSocketAdapter(app)

    expect(adapters).toHaveLength(1)
    expect(adapters[0]).toBeInstanceOf(RedisIoAdapter)

    await app.close()
  })
})
