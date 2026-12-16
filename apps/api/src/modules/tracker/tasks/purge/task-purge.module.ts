import { Module } from '@nestjs/common'
import { TaskPurgeService } from './task-purge.service'
import { TaskPurgeRepository } from './task-purge.repository'

@Module({
  providers: [TaskPurgeRepository, TaskPurgeService],
  exports: [TaskPurgeService],
})
export class TaskPurgeModule {}
