import { Module } from '@nestjs/common'
import { RealtimeModule } from '@modules/realtime'
import { ProjectAccessModule } from '@modules/tracker/projects/access'
import { TasksModule } from '../tasks.module'
import { TaskCommentsController } from './task-comments.controller'
import { TaskCommentsService } from './task-comments.service'
import { TaskCommentsRepository } from './task-comments.repository'

@Module({
  imports: [RealtimeModule, ProjectAccessModule, TasksModule],
  controllers: [TaskCommentsController],
  providers: [TaskCommentsRepository, TaskCommentsService],
  exports: [TaskCommentsService],
})
export class TaskCommentsModule {}
