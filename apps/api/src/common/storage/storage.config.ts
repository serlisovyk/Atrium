import type { ConfigService } from '@nestjs/config'
import type { S3ClientConfig } from '@aws-sdk/client-s3'
import { getEnv, type AppEnv } from '@common/config'
import { STORAGE_CONNECT_TIMEOUT_MS } from './storage.constants'

export function getStorageConfig(
  configService: ConfigService<AppEnv, true>,
): S3ClientConfig {
  return {
    endpoint: getEnv(configService, 'storage.endpoint') || undefined,
    region: getEnv(configService, 'storage.region'),
    forcePathStyle: getEnv(configService, 'storage.forcePathStyle'),
    credentials: {
      accessKeyId: getEnv(configService, 'storage.accessKeyId'),
      secretAccessKey: getEnv(configService, 'storage.secretAccessKey'),
    },
    requestHandler: { connectionTimeout: STORAGE_CONNECT_TIMEOUT_MS },
  }
}
