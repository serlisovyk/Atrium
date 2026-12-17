import { Module } from '@nestjs/common'
import { TaskWatchersModule } from '../task-watchers.module'
import { TaskWatchersCommentListener } from './task-comment.listener'
import { TaskWatchersTaskListener } from './task.listener'

@Module({
  imports: [TaskWatchersModule],
  providers: [TaskWatchersTaskListener, TaskWatchersCommentListener],
})
export class TaskWatchersListenersModule {}
