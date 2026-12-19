import { BullModule, getQueueToken } from '@nestjs/bullmq'
import { Module } from '@nestjs/common'
import type { Queue } from 'bullmq'
import { UsersModule } from '@modules/identity/users'
import { AuditModule } from '@modules/platform/audit'
import { JobsController } from './jobs.controller'
import { JobsService } from './jobs.service'
import { JOB_QUEUE_NAMES, JOB_QUEUES_TOKEN } from './jobs.constants'

@Module({
  imports: [
    BullModule.registerQueue(...JOB_QUEUE_NAMES.map((name) => ({ name }))),
    AuditModule,
    UsersModule,
  ],
  controllers: [JobsController],
  providers: [
    {
      provide: JOB_QUEUES_TOKEN,
      inject: JOB_QUEUE_NAMES.map((name) => getQueueToken(name)),
      useFactory: (...queues: Queue[]) => queues,
    },
    JobsService,
  ],
})
export class JobsModule {}
