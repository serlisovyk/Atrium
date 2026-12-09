import { Module } from '@nestjs/common'
import { ProjectsModule } from '@modules/projects'
import { TaskCommentsController } from './task-comments.controller'
import { TaskCommentsService } from './task-comments.service'

@Module({
  imports: [ProjectsModule],
  controllers: [TaskCommentsController],
  providers: [TaskCommentsService],
})
export class TaskCommentsModule {}
