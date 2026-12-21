import { Logger } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { Test } from '@nestjs/testing'
import { afterEach, describe, expect, test, vi } from 'vitest'
import { validateEnv, type AppEnv } from '@common/config'
import { RedisIoAdapter, RedisService } from '@common/redis'
import { TEST_ENV } from '@tests/support/setup/test-env'

const UNREACHABLE_REDIS_URL = 'redis://localhost:1'

const OBSERVED_FAILURES = 4

const OBSERVATION_TIMEOUT_MS = 10_000

const rejections: unknown[] = []

function remember(reason: unknown) {
  rejections.push(reason)
}

afterEach(() => {
  process.off('unhandledRejection', remember)
  vi.restoreAllMocks()
  rejections.length = 0
})

describe('RedisIoAdapter', () => {
  test('leaves no unhandled rejection while Redis is unreachable', async () => {
    process.on('unhandledRejection', remember)

    const warn = vi.spyOn(Logger.prototype, 'warn').mockReturnValue()

    const config = new ConfigService<AppEnv, true>(
      validateEnv({ ...TEST_ENV, REDIS_URL: UNREACHABLE_REDIS_URL }),
    )
    const moduleRef = await Test.createTestingModule({
      providers: [RedisService, { provide: ConfigService, useValue: config }],
    }).compile()
    const context = await moduleRef.init()
    const adapter = new RedisIoAdapter(context)
    const server = adapter.createIOServer(0)

    await vi.waitFor(
      () => expect(warn.mock.calls.length).toBeGreaterThanOrEqual(OBSERVED_FAILURES),
      { timeout: OBSERVATION_TIMEOUT_MS },
    )
    await new Promise((resolve) => setImmediate(resolve))

    await adapter.close(server)
    await context.close()

    expect(rejections).toEqual([])
  })
})
