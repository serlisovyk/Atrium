import { Module } from '@nestjs/common'
import { ProjectsModule } from '@modules/projects'
import { UsersModule } from '@modules/users'
import { TaskFeedController } from './task-feed.controller'
import { TaskFeedService } from './task-feed.service'

@Module({
  imports: [ProjectsModule, UsersModule],
  controllers: [TaskFeedController],
  providers: [TaskFeedService],
})
export class TaskFeedModule {}
