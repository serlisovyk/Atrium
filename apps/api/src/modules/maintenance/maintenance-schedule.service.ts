import { InjectQueue } from '@nestjs/bullmq'
import {
  Injectable,
  Logger,
  type OnApplicationBootstrap,
  type OnModuleInit,
} from '@nestjs/common'
import type { Queue } from 'bullmq'
import {
  MAINTENANCE_JOB,
  MAINTENANCE_QUEUE,
  NIGHTLY_PATTERN,
  SCHEDULE_TIMEZONE,
} from './maintenance.constants'

@Injectable()
export class MaintenanceScheduleService
  implements OnModuleInit, OnApplicationBootstrap
{
  private readonly logger = new Logger(MaintenanceScheduleService.name)

  constructor(@InjectQueue(MAINTENANCE_QUEUE) private readonly queue: Queue) {}

  onModuleInit(): void {
    this.queue.on('error', (error: Error) => {
      this.logger.warn(`Queue error: ${error.message || error.name}`)
    })
  }

  onApplicationBootstrap(): void {
    void this.register()
  }

  async register(): Promise<void> {
    try {
      for (const name of Object.values(MAINTENANCE_JOB)) {
        await this.queue.upsertJobScheduler(
          name,
          { pattern: NIGHTLY_PATTERN, tz: SCHEDULE_TIMEZONE },
          { name },
        )
      }
    } catch (error) {
      this.logger.error(error)
    }
  }
}
