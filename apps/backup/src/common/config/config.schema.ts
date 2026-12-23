import { z } from 'zod'
import {
  LOG_LEVEL,
  NODE_ENV,
  NOT_SET_MESSAGE,
  POSTGRES_PROTOCOL_PATTERN,
  REDIS_PROTOCOL_PATTERN,
} from './config.constants'

export const envSchema = z.object({
  NODE_ENV: z.enum(NODE_ENV),
  LOG_LEVEL: z.enum(LOG_LEVEL),
  DATABASE_URL: z.url({ protocol: POSTGRES_PROTOCOL_PATTERN }),
  REDIS_URL: z.url({ protocol: REDIS_PROTOCOL_PATTERN }),
  BACKUP_DIR: z.string(NOT_SET_MESSAGE).min(1, NOT_SET_MESSAGE),
})
