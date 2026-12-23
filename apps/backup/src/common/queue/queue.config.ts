import type { BullRootModuleOptions } from '@nestjs/bullmq'
import type { ConfigService } from '@nestjs/config'
import { getEnv, type AppEnv } from '@common/config'
import { toQueueConnection } from './queue.utils'
import { DEFAULT_JOB_OPTIONS } from './queue.constants'

export function getQueueConfig(
  configService: ConfigService<AppEnv, true>,
): BullRootModuleOptions {
  return {
    connection: toQueueConnection(getEnv(configService, 'redis.url')),
    prefix: getEnv(configService, 'queue.prefix'),
    defaultJobOptions: DEFAULT_JOB_OPTIONS,
  }
}
