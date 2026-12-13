import { Module } from '@nestjs/common'
import { TaskLinksService } from './task-links.service'

@Module({
  providers: [TaskLinksService],
  exports: [TaskLinksService],
})
export class TaskLinksModule {}
