import { z } from 'zod'
import { DEFAULT_PORT, MAX_PORT, MIN_PORT, NODE_ENV } from '@shared/constants'

const appEnvSchema = z.object({
  NODE_ENV: z.enum(NODE_ENV).default(NODE_ENV.DEVELOPMENT),
  PORT: z.coerce.number().int().min(MIN_PORT).max(MAX_PORT).default(DEFAULT_PORT),
})

const databaseEnvSchema = z.object({
  DATABASE_URL: z.url({ protocol: /^postgres(ql)?$/ }),
})

export const envSchema = z.object({
  app: appEnvSchema,
  database: databaseEnvSchema,
})
