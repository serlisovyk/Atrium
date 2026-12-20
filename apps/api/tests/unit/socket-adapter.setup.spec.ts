import { ConfigService } from '@nestjs/config'
import { Test } from '@nestjs/testing'
import { describe, expect, test } from 'vitest'
import { validateEnv, type AppEnv } from '@common/config'
import { RedisIoAdapter, RedisService } from '@common/redis'
import { setupSocketAdapter } from '@shared/setup'
import { TEST_ENV } from '@tests/support/setup/test-env'

describe('setupSocketAdapter', () => {
  test('sets the Redis adapter as the WebSocket adapter of the app', async () => {
    const config = new ConfigService<AppEnv, true>(
      validateEnv({ ...TEST_ENV, REDIS_URL: 'redis://localhost:1' }),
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
