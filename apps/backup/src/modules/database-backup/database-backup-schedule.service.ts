import { InjectQueue } from '@nestjs/bullmq'
import {
  Injectable,
  Logger,
  type OnApplicationBootstrap,
  type OnModuleInit,
} from '@nestjs/common'
import type { Queue } from 'bullmq'
import { BACKUP_JOB, BACKUP_QUEUE } from '@atrium/shared'
import { warnOnQueueError } from '@common/queue'
import {
  DUMP_PATTERN,
  DUMPS_AT_ONCE,
  SCHEDULE_TIMEZONE,
} from './database-backup.constants'

@Injectable()
export class DatabaseBackupScheduleService
  implements OnModuleInit, OnApplicationBootstrap
{
  private readonly logger = new Logger(DatabaseBackupScheduleService.name)

  constructor(@InjectQueue(BACKUP_QUEUE) private readonly queue: Queue) {}

  onModuleInit(): void {
    warnOnQueueError(this.queue, this.logger)
  }

  onApplicationBootstrap(): void {
    void this.register()
  }

  async register(): Promise<void> {
    try {
      await this.queue.setGlobalConcurrency(DUMPS_AT_ONCE)
      await this.queue.upsertJobScheduler(
        BACKUP_JOB.DB_BACKUP,
        { pattern: DUMP_PATTERN, tz: SCHEDULE_TIMEZONE },
        { name: BACKUP_JOB.DB_BACKUP },
      )
    } catch (error) {
      this.logger.error(error)
    }
  }
}
