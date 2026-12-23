import type { z } from 'zod'
import type { envSchema } from './config.schema'

export type RawEnv = z.infer<typeof envSchema>

export interface AppConfig {
  logLevel: RawEnv['LOG_LEVEL']
  isProduction: boolean
}

export interface UrlConfig {
  url: string
}

export interface QueueConfig {
  prefix: string
}

export interface BackupConfig {
  directory: string
}

export interface AppEnv {
  app: AppConfig
  database: UrlConfig
  redis: UrlConfig
  queue: QueueConfig
  backup: BackupConfig
}
