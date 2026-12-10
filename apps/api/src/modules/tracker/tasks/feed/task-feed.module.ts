import { Module } from '@nestjs/common'
import { UsersModule } from '@modules/identity/users'
import { ProjectAccessModule } from '@modules/tracker/projects/access'
import { TaskFeedController } from './task-feed.controller'
import { TaskFeedService } from './task-feed.service'

@Module({
  imports: [ProjectAccessModule, UsersModule],
  controllers: [TaskFeedController],
  providers: [TaskFeedService],
})
export class TaskFeedModule {}
