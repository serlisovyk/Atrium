import { Module } from '@nestjs/common'
import { TaskWatchersModule } from '../task-watchers.module'
import { TaskWatchersMemberListener } from './member.listener'
import { TaskWatchersGuestListener } from './project-guest.listener'
import { TaskWatchersCommentListener } from './task-comment.listener'
import { TaskWatchersTaskListener } from './task.listener'

@Module({
  imports: [TaskWatchersModule],
  providers: [
    TaskWatchersTaskListener,
    TaskWatchersCommentListener,
    TaskWatchersMemberListener,
    TaskWatchersGuestListener,
  ],
})
export class TaskWatchersListenersModule {}
