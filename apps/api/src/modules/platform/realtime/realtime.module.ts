import { Module } from '@nestjs/common'
import { SessionsModule } from '@modules/identity/sessions'
import { UsersModule } from '@modules/identity/users'
import { ProjectAccessModule } from '@modules/tracker/projects/access'
import { TasksModule } from '@modules/tracker/tasks'
import { JwtModule } from '@common/jwt'
import { RealtimeGateway } from './realtime.gateway'
import { RealtimeAuthService } from './realtime-auth.service'
import { RealtimeService } from './realtime.service'
import { LabelListener } from './listeners/label.listener'
import { MemberListener } from './listeners/member.listener'
import { NotificationListener } from './listeners/notification.listener'
import { ProjectGuestListener } from './listeners/project-guest.listener'
import { ProjectListener } from './listeners/project.listener'
import { SessionListener } from './listeners/session.listener'
import { SprintListener } from './listeners/sprint.listener'
import { StatusListener } from './listeners/status.listener'
import { TaskAttachmentListener } from './listeners/task-attachment.listener'
import { TaskCommentListener } from './listeners/task-comment.listener'
import { TaskTemplateListener } from './listeners/task-template.listener'
import { TaskTimeEntryListener } from './listeners/task-time-entry.listener'
import { TaskTimerListener } from './listeners/task-timer.listener'
import { TaskListener } from './listeners/task.listener'
import { WorkspaceListener } from './listeners/workspace.listener'

@Module({
  imports: [
    JwtModule,
    SessionsModule,
    UsersModule,
    ProjectAccessModule,
    TasksModule,
  ],
  providers: [
    RealtimeGateway,
    RealtimeAuthService,
    RealtimeService,
    StatusListener,
    TaskListener,
    TaskAttachmentListener,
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
export class RealtimeModule {}
