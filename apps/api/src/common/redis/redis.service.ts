import { Injectable, Logger, type OnModuleDestroy } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { Redis } from 'ioredis'
import { getEnv, type AppEnv } from '@common/config'
import { toErrorReason } from '@shared/utils'
import {
  REDIS_COMMAND_TIMEOUT_MS,
  REDIS_CONNECT_TIMEOUT_MS,
  REDIS_MAX_RETRIES_PER_REQUEST,
} from './redis.constants'

@Injectable()
export class RedisService extends Redis implements OnModuleDestroy {
  private readonly logger = new Logger(RedisService.name)

  constructor(configService: ConfigService<AppEnv, true>) {
    super(getEnv(configService, 'redis.url'), {
      lazyConnect: true,
      connectTimeout: REDIS_CONNECT_TIMEOUT_MS,
      commandTimeout: REDIS_COMMAND_TIMEOUT_MS,
      maxRetriesPerRequest: REDIS_MAX_RETRIES_PER_REQUEST,
    })

    this.on('error', (error: Error) => {
      this.logger.warn(`Redis error: ${toErrorReason(error)}`)
    })
  }

  async isUp(): Promise<boolean> {
    try {
      await this.ping()

      return true
    } catch {
      return false
    }
  }

  onModuleDestroy(): void {
    this.disconnect()
  }
}
