import { ConfigService } from '@nestjs/config'
import { afterAll, beforeEach, describe, expect, test, vi } from 'vitest'
import { z } from 'zod'
import { validateEnv, type AppEnv } from '@common/config'
import { StorageService } from '@common/storage'
import { TEST_ENV } from '@tests/support/setup/test-env'

const NOW = new Date('2026-12-22T10:00:00.000Z')

const UPLOAD = {
  key: 'tmp/0195d6c0-0000-7000-8000-000000000001',
  contentType: 'image/png',
  sizeMax: 1024,
  expiresInSeconds: 300,
}

const policySchema = z.object({
  expiration: z.iso.datetime(),
  conditions: z.array(z.unknown()),
})

describe('StorageService.signUpload', () => {
  const storage = new StorageService(
    new ConfigService<AppEnv, true>(validateEnv(TEST_ENV)),
  )

  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(NOW)
  })

  afterAll(() => {
    vi.useRealTimers()
    storage.onModuleDestroy()
  })

  test('posts to the bucket with the key and the type among the fields', async () => {
    const form = await storage.signUpload(UPLOAD)

    expect(form.url).toBe('http://localhost:8333/atrium')
    expect(form.fields).toMatchObject({
      key: UPLOAD.key,
      'Content-Type': UPLOAD.contentType,
    })
  })

  test('allows exactly that key and type, at most the size, for five minutes', async () => {
    const form = await storage.signUpload(UPLOAD)

    const policy = policySchema.parse(
      JSON.parse(Buffer.from(form.fields.Policy ?? '', 'base64').toString()),
    )

    expect(policy.expiration).toBe('2026-12-22T10:05:00Z')
    expect(policy.conditions).toEqual(
      expect.arrayContaining([
        ['content-length-range', 1, UPLOAD.sizeMax],
        { key: UPLOAD.key },
        { 'Content-Type': UPLOAD.contentType },
        { bucket: TEST_ENV.S3_BUCKET },
      ]),
    )
  })
})
