import { z } from 'zod'
import {
  DEFAULT_PORT,
  MAX_PORT,
  MIN_PORT,
  NODE_ENV,
  POSTGRES_PROTOCOL_PATTERN,
} from '@shared/constants'

export const envSchema = z
  .object({
    NODE_ENV: z.enum(NODE_ENV).default(NODE_ENV.DEVELOPMENT),
    PORT: z.coerce.number().int().min(MIN_PORT).max(MAX_PORT).default(DEFAULT_PORT),
    DATABASE_URL: z.url({ protocol: POSTGRES_PROTOCOL_PATTERN }),
  })
  .transform((env) => ({
    app: { nodeEnv: env.NODE_ENV, port: env.PORT },
    database: { url: env.DATABASE_URL },
  }))
