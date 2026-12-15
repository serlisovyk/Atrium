import { Module } from '@nestjs/common'
import { TaskHistoryService } from './task-history.service'
import { TaskEventsRepository } from './task-events.repository'

@Module({
  providers: [TaskEventsRepository, TaskHistoryService],
  exports: [TaskHistoryService],
})
export class TaskHistoryModule {}
