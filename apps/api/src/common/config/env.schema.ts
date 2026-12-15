import { z } from 'zod'
import { PASSWORD_MIN_LENGTH } from '@atrium/shared'
import {
  DEFAULT_DEMO_PASSWORD,
  DEFAULT_LOG_LEVEL,
  DEFAULT_PORT,
  JWT_SECRET_MIN_LENGTH,
  LOG_LEVEL,
  MAX_PORT,
  MIN_PORT,
  NODE_ENV,
  POSTGRES_PROTOCOL_PATTERN,
  QUEUE_PREFIX,
  REDIS_PROTOCOL_PATTERN,
  TEST_QUEUE_PREFIX,
  TRAILING_SLASHES_PATTERN,
} from '@shared/constants'

export const envSchema = z
  .object({
    NODE_ENV: z.enum(NODE_ENV).default(NODE_ENV.DEVELOPMENT),
    LOG_LEVEL: z.enum(LOG_LEVEL).optional(),
    PORT: z.coerce.number().int().min(MIN_PORT).max(MAX_PORT).default(DEFAULT_PORT),
    TRUST_PROXY: z.coerce.number().int().min(0).default(0),
    DATABASE_URL: z.url({ protocol: POSTGRES_PROTOCOL_PATTERN }),
    REDIS_URL: z.url({ protocol: REDIS_PROTOCOL_PATTERN }),
    WEB_URL: z.url().transform((url) => url.replace(TRAILING_SLASHES_PATTERN, '')),
    JWT_ACCESS_SECRET: z.string().min(JWT_SECRET_MIN_LENGTH),
    ADMIN_EMAIL: z
      .string()
      .trim()
      .toLowerCase()
      .pipe(z.union([z.literal(''), z.email()]))
      .default(''),
    DEMO_PASSWORD: z
      .string()
      .min(PASSWORD_MIN_LENGTH)
      .default(DEFAULT_DEMO_PASSWORD),
  })
  .transform((env) => ({
    app: {
      nodeEnv: env.NODE_ENV,
      port: env.PORT,
      isProduction: env.NODE_ENV === NODE_ENV.PRODUCTION,
      webUrl: env.WEB_URL,
      trustedProxies: env.TRUST_PROXY,
      logLevel: env.LOG_LEVEL ?? DEFAULT_LOG_LEVEL[env.NODE_ENV],
    },
    database: { url: env.DATABASE_URL },
    redis: { url: env.REDIS_URL },
    queue: {
      prefix: env.NODE_ENV === NODE_ENV.TEST ? TEST_QUEUE_PREFIX : QUEUE_PREFIX,
    },
    auth: {
      jwtAccessSecret: env.JWT_ACCESS_SECRET,
      adminEmail: env.ADMIN_EMAIL || null,
    },
    demo: { password: env.DEMO_PASSWORD },
  }))
