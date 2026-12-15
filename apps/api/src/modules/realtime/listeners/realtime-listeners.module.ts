import { Module } from '@nestjs/common'
import { TasksModule } from '@modules/tracker/tasks'
import { RealtimeModule } from '../realtime.module'
import { StatusListener } from './status.listener'
import { TaskCommentListener } from './task-comment.listener'
import { TaskTimeEntryListener } from './task-time-entry.listener'
import { TaskTimerListener } from './task-timer.listener'
import { TaskListener } from './task.listener'

@Module({
  imports: [RealtimeModule, TasksModule],
  providers: [
    StatusListener,
    TaskListener,
    TaskCommentListener,
    TaskTimeEntryListener,
    TaskTimerListener,
  ],
})
export class RealtimeListenersModule {}
