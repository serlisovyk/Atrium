import { ConfigService } from '@nestjs/config'
import { describe, expect, test } from 'vitest'
import { validateEnv, type AppEnv } from '@common/config'
import { getStorageConfig } from '@common/storage'
import { TEST_ENV } from '@tests/support/setup/test-env'

function toStorageOptions(overrides: Record<string, string>) {
  const env = validateEnv({ ...TEST_ENV, ...overrides })

  return getStorageConfig(new ConfigService<AppEnv, true>(env))
}

describe('getStorageConfig', () => {
  test('points the client at the storage of S3_ENDPOINT', () => {
    const options = toStorageOptions({})

    expect(options).toMatchObject({
      endpoint: TEST_ENV.S3_ENDPOINT,
      region: TEST_ENV.S3_REGION,
      forcePathStyle: true,
      credentials: {
        accessKeyId: TEST_ENV.S3_ACCESS_KEY_ID,
        secretAccessKey: TEST_ENV.S3_SECRET_ACCESS_KEY,
      },
    })
  })

  test('leaves the endpoint to the SDK for AWS', () => {
    const options = toStorageOptions({
      S3_ENDPOINT: '',
      S3_FORCE_PATH_STYLE: 'false',
    })

    expect(options.endpoint).toBeUndefined()
    expect(options.forcePathStyle).toBe(false)
  })
})
