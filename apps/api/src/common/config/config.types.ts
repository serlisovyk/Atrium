import type { z } from 'zod'
import type { envSchema } from './config.schema'

export type RawEnv = z.infer<typeof envSchema>

export interface AppConfig {
  nodeEnv: RawEnv['NODE_ENV']
  port: number
  isProduction: boolean
  webUrl: string
  trustedProxies: number
  logLevel: RawEnv['LOG_LEVEL']
}

export interface QueueConfig {
  prefix: string
}

export interface AuthConfig {
  jwtAccessSecret: string
  adminEmail: string | null
}

export interface UrlConfig {
  url: string
}

export interface AppEnv {
  app: AppConfig
  database: UrlConfig
  redis: UrlConfig
  queue: QueueConfig
  auth: AuthConfig
}
