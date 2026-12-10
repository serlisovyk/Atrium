import { Module } from '@nestjs/common'
import { AuditModule } from '@modules/audit'
import { AccountModule } from '@modules/identity/account'
import { AdminModule } from '@modules/identity/admin'
import { AuthModule } from '@modules/identity/auth'
import { PasswordResetModule } from '@modules/identity/password-reset'
import { SessionsModule } from '@modules/identity/sessions'
import { UsersModule } from '@modules/identity/users'
import { RealtimeModule } from '@modules/realtime'
import { SystemModule } from '@modules/system'
import { LabelsModule } from '@modules/tracker/labels'
import { ProjectsModule } from '@modules/tracker/projects'
import { StatusesModule } from '@modules/tracker/statuses'
import { TasksModule } from '@modules/tracker/tasks'
import { TaskCommentsModule } from '@modules/tracker/tasks/comments'
import { TaskFeedModule } from '@modules/tracker/tasks/feed'
import { InvitesModule } from '@modules/workspaces/invites'
import { MembersModule } from '@modules/workspaces/members'
import { WorkspacesModule } from '@modules/workspaces/workspaces'
import { ConfigModule } from '@common/config'
import { PrismaModule } from '@common/prisma'
import { RedisModule } from '@common/redis'

@Module({
  imports: [
    ConfigModule,
    PrismaModule,
    RedisModule,
    SystemModule,
    UsersModule,
    SessionsModule,
    AuthModule,
    AuditModule,
    AccountModule,
    AdminModule,
    WorkspacesModule,
    MembersModule,
    InvitesModule,
    ProjectsModule,
    StatusesModule,
    LabelsModule,
    TasksModule,
    TaskCommentsModule,
    TaskFeedModule,
    RealtimeModule,
    PasswordResetModule,
  ],
})
export class AppModule {}
