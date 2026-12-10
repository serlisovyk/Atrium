import { Module } from '@nestjs/common'
import { RealtimeModule } from '@modules/realtime'
import { ProjectAccessModule } from '@modules/tracker/projects/access'
import { TaskCommentsController } from './task-comments.controller'
import { TaskCommentsService } from './task-comments.service'

@Module({
  imports: [RealtimeModule, ProjectAccessModule],
  controllers: [TaskCommentsController],
  providers: [TaskCommentsService],
})
export class TaskCommentsModule {}
