import type { ConfigService } from '@nestjs/config'
import { describe, expect, test, vi } from 'vitest'
import type { AppEnv } from '@common/config'
import { getPrismaConfig } from './prisma.config'
import { DATABASE_CONNECTION_TIMEOUT_MS } from './prisma.constants'

vi.hoisted(() => {
  vi.stubEnv('DATABASE_URL', 'postgresql://stub:stub@localhost:5432/stub')
})

const DATABASE_URL = 'postgresql://atrium:atrium@localhost:5432/atrium'

function createConfigService() {
  return { get: () => DATABASE_URL } as unknown as ConfigService<AppEnv, true>
}

describe('getPrismaConfig', () => {
  test('passes the database url and both timeouts to the pool', () => {
    expect(getPrismaConfig(createConfigService())).toStrictEqual({
      connectionString: DATABASE_URL,
      connectionTimeoutMillis: DATABASE_CONNECTION_TIMEOUT_MS,
      query_timeout: 5000,
    })
  })
})
