import { z } from 'zod'
import { LOG_LEVEL } from '@shared/constants'
import { toEmailList } from './email-list.utils'
import {
  BOOLEAN_VALUES,
  JWT_SECRET_MIN_LENGTH,
  MAX_PORT,
  MIN_PORT,
  NODE_ENV,
  NOT_SET_MESSAGE,
  NOT_SET_OR_HTTP_URL_MESSAGE,
  POSTGRES_PROTOCOL_PATTERN,
  REDIS_PROTOCOL_PATTERN,
  SET_WITH_GITHUB_ID_MESSAGE,
  SET_WITH_GITHUB_SECRET_MESSAGE,
  SET_WITH_GOOGLE_ID_MESSAGE,
  SET_WITH_GOOGLE_SECRET_MESSAGE,
  STORAGE_PROTOCOL_PATTERN,
  TRAILING_SLASHES_PATTERN,
} from './config.constants'

const envFieldsSchema = z.object({
  NODE_ENV: z.enum(NODE_ENV),
  LOG_LEVEL: z.enum(LOG_LEVEL),
  PORT: z
    .string(NOT_SET_MESSAGE)
    .min(1, NOT_SET_MESSAGE)
    .transform(Number)
    .pipe(z.number().int().min(MIN_PORT).max(MAX_PORT)),
  TRUST_PROXY: z
    .string(NOT_SET_MESSAGE)
    .min(1, NOT_SET_MESSAGE)
    .transform(Number)
    .pipe(z.number().int().min(0)),
  DATABASE_URL: z.url({ protocol: POSTGRES_PROTOCOL_PATTERN }),
  REDIS_URL: z.url({ protocol: REDIS_PROTOCOL_PATTERN }),
  WEB_URL: z.url().transform((url) => url.replace(TRAILING_SLASHES_PATTERN, '')),
  JWT_ACCESS_SECRET: z.string().min(JWT_SECRET_MIN_LENGTH),
  ADMIN_EMAILS: z
    .string(NOT_SET_MESSAGE)
    .trim()
    .toLowerCase()
    .transform(toEmailList)
    .pipe(z.array(z.email())),
  GITHUB_CLIENT_ID: z.string(NOT_SET_MESSAGE).trim(),
  GITHUB_CLIENT_SECRET: z.string(NOT_SET_MESSAGE).trim(),
  GOOGLE_CLIENT_ID: z.string(NOT_SET_MESSAGE).trim(),
  GOOGLE_CLIENT_SECRET: z.string(NOT_SET_MESSAGE).trim(),
  S3_ENDPOINT: z.union(
    [z.literal(''), z.url({ protocol: STORAGE_PROTOCOL_PATTERN })],
    NOT_SET_OR_HTTP_URL_MESSAGE,
  ),
  S3_REGION: z.string(NOT_SET_MESSAGE).min(1, NOT_SET_MESSAGE),
  S3_BUCKET: z.string(NOT_SET_MESSAGE).min(1, NOT_SET_MESSAGE),
  S3_ACCESS_KEY_ID: z.string(NOT_SET_MESSAGE).min(1, NOT_SET_MESSAGE),
  S3_SECRET_ACCESS_KEY: z.string(NOT_SET_MESSAGE).min(1, NOT_SET_MESSAGE),
  S3_FORCE_PATH_STYLE: z
    .enum(BOOLEAN_VALUES)
    .transform((value) => value === BOOLEAN_VALUES.TRUE),
})

export const envSchema = envFieldsSchema
  .refine((env) => env.GITHUB_CLIENT_ID || !env.GITHUB_CLIENT_SECRET, {
    path: ['GITHUB_CLIENT_ID'],
    error: SET_WITH_GITHUB_SECRET_MESSAGE,
  })
  .refine((env) => env.GITHUB_CLIENT_SECRET || !env.GITHUB_CLIENT_ID, {
    path: ['GITHUB_CLIENT_SECRET'],
    error: SET_WITH_GITHUB_ID_MESSAGE,
  })
  .refine((env) => env.GOOGLE_CLIENT_ID || !env.GOOGLE_CLIENT_SECRET, {
    path: ['GOOGLE_CLIENT_ID'],
    error: SET_WITH_GOOGLE_SECRET_MESSAGE,
  })
  .refine((env) => env.GOOGLE_CLIENT_SECRET || !env.GOOGLE_CLIENT_ID, {
    path: ['GOOGLE_CLIENT_SECRET'],
    error: SET_WITH_GOOGLE_ID_MESSAGE,
  })
