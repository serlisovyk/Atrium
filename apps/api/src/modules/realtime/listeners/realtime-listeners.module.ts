import { Module } from '@nestjs/common'
import { TasksModule } from '@modules/tracker/tasks'
import { RealtimeModule } from '../realtime.module'
import { StatusListener } from './status.listener'
import { TaskCommentListener } from './task-comment.listener'
import { TaskTimeEntryListener } from './task-time-entry.listener'
import { TaskListener } from './task.listener'

@Module({
  imports: [RealtimeModule, TasksModule],
  providers: [
    StatusListener,
    TaskListener,
    TaskCommentListener,
    TaskTimeEntryListener,
  ],
})
export class RealtimeListenersModule {}
