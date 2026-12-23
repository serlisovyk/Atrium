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
  adminEmails: string[]
}

export interface OAuthCredentials {
  clientId: string
  clientSecret: string
}

export interface OAuthConfig {
  github: OAuthCredentials | null
  google: OAuthCredentials | null
}

export interface StorageConfig {
  endpoint: string
  region: string
  bucket: string
  accessKeyId: string
  secretAccessKey: string
  forcePathStyle: boolean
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
  oauth: OAuthConfig
  storage: StorageConfig
}
