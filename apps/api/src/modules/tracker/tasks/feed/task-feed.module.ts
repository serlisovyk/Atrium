import { Module } from '@nestjs/common'
import { UsersModule } from '@modules/identity/users'
import { LabelsModule } from '@modules/tracker/labels'
import { ProjectAccessModule } from '@modules/tracker/projects/access'
import { StatusesModule } from '@modules/tracker/statuses'
import { TaskFeedController } from './task-feed.controller'
import { TaskFeedService } from './task-feed.service'

@Module({
  imports: [ProjectAccessModule, UsersModule, StatusesModule, LabelsModule],
  controllers: [TaskFeedController],
  providers: [TaskFeedService],
})
export class TaskFeedModule {}
