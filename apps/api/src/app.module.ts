import { Module } from '@nestjs/common'
import { AuditModule } from '@modules/audit'
import { AccountModule } from '@modules/identity/account'
import { AdminModule } from '@modules/identity/admin'
import { AuthModule } from '@modules/identity/auth'
import { PasswordResetModule } from '@modules/identity/password-reset'
import { SessionsModule } from '@modules/identity/sessions'
import { UsersModule } from '@modules/identity/users'
import { LabelsModule } from '@modules/labels'
import { ProjectsModule } from '@modules/projects'
import { RealtimeModule } from '@modules/realtime'
import { StatusesModule } from '@modules/statuses'
import { SystemModule } from '@modules/system'
import { TasksModule } from '@modules/tasks'
import { TaskCommentsModule } from '@modules/tasks/comments'
import { TaskFeedModule } from '@modules/tasks/feed'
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
