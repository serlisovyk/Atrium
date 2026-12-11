import { Module } from '@nestjs/common'
import { UsersModule } from '@modules/identity/users'
import { LabelsModule } from '@modules/tracker/labels'
import { ProjectAccessModule } from '@modules/tracker/projects/access'
import { SprintsModule } from '@modules/tracker/sprints'
import { StatusesModule } from '@modules/tracker/statuses'
import { TasksModule } from '../tasks.module'
import { TaskCommentsModule } from '../comments'
import { TaskHistoryModule } from '../history'
import { TaskFeedController } from './task-feed.controller'
import { TaskFeedService } from './task-feed.service'

@Module({
  imports: [
    ProjectAccessModule,
    UsersModule,
    StatusesModule,
    LabelsModule,
    SprintsModule,
    TasksModule,
    TaskHistoryModule,
    TaskCommentsModule,
  ],
  controllers: [TaskFeedController],
  providers: [TaskFeedService],
})
export class TaskFeedModule {}
