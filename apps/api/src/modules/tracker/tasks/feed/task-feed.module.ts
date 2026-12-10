import { Module } from '@nestjs/common'
import { UsersModule } from '@modules/identity/users'
import { ProjectsModule } from '@modules/tracker/projects'
import { TaskFeedController } from './task-feed.controller'
import { TaskFeedService } from './task-feed.service'

@Module({
  imports: [ProjectsModule, UsersModule],
  controllers: [TaskFeedController],
  providers: [TaskFeedService],
})
export class TaskFeedModule {}
