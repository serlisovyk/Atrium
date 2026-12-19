import { Module } from '@nestjs/common'
import { TaskWatchersService } from './task-watchers.service'
import { TaskWatchersRepository } from './task-watchers.repository'
import { TaskWatchersMemberListener } from './listeners/member.listener'
import { TaskWatchersGuestListener } from './listeners/project-guest.listener'
import { TaskWatchersCommentListener } from './listeners/task-comment.listener'
import { TaskWatchersTaskListener } from './listeners/task.listener'

@Module({
  providers: [
    TaskWatchersRepository,
    TaskWatchersService,
    TaskWatchersTaskListener,
    TaskWatchersCommentListener,
    TaskWatchersMemberListener,
    TaskWatchersGuestListener,
  ],
  exports: [TaskWatchersService],
})
export class TaskWatchersModule {}
