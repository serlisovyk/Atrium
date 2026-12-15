import { Module } from '@nestjs/common'
import { TaskLinksService } from './task-links.service'
import { TaskLinksRepository } from './task-links.repository'

@Module({
  providers: [TaskLinksRepository, TaskLinksService],
  exports: [TaskLinksService],
})
export class TaskLinksModule {}
