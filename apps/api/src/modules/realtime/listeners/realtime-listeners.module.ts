import { Module } from '@nestjs/common'
import { TasksModule } from '@modules/tracker/tasks'
import { RealtimeModule } from '../realtime.module'
import { LabelListener } from './label.listener'
import { MemberListener } from './member.listener'
import { NotificationListener } from './notification.listener'
import { ProjectGuestListener } from './project-guest.listener'
import { ProjectListener } from './project.listener'
import { SessionListener } from './session.listener'
import { SprintListener } from './sprint.listener'
import { StatusListener } from './status.listener'
import { TaskCommentListener } from './task-comment.listener'
import { TaskTemplateListener } from './task-template.listener'
import { TaskTimeEntryListener } from './task-time-entry.listener'
import { TaskTimerListener } from './task-timer.listener'
import { TaskListener } from './task.listener'
import { WorkspaceListener } from './workspace.listener'

@Module({
  imports: [RealtimeModule, TasksModule],
  providers: [
    StatusListener,
    TaskListener,
    TaskCommentListener,
    TaskTimeEntryListener,
    TaskTimerListener,
    ProjectListener,
    ProjectGuestListener,
    MemberListener,
    NotificationListener,
    WorkspaceListener,
    LabelListener,
    SprintListener,
    TaskTemplateListener,
    SessionListener,
  ],
})
export class RealtimeListenersModule {}
