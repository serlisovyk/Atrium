import { z } from 'zod'
import { appEnvSchema, databaseEnvSchema } from './env'

export const envSchema = z.object({
  app: appEnvSchema,
  database: databaseEnvSchema,
})
