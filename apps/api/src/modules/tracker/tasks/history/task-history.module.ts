import { Module } from '@nestjs/common'
import { TaskHistoryService } from './task-history.service'
import { TaskHistoryRepository } from './task-history.repository'

@Module({
  providers: [TaskHistoryRepository, TaskHistoryService],
  exports: [TaskHistoryService],
})
export class TaskHistoryModule {}
