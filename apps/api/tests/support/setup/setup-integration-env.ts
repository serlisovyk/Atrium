import { inject } from 'vitest'
import { TEST_ENV } from './test-env'
import { toWorkerResources } from './worker-resources'

for (const [name, value] of Object.entries(TEST_ENV)) {
  process.env[name] ??= value
}

const { databaseUrl, redisUrl } = toWorkerResources(
  inject('databaseTemplateUrl'),
  process.env.REDIS_URL ?? TEST_ENV.REDIS_URL,
  Number(process.env.VITEST_POOL_ID),
)

process.env.DATABASE_URL = databaseUrl
process.env.REDIS_URL = redisUrl
