import { Module } from '@nestjs/common'
import { AccountModule } from '@modules/account'
import { AdminModule } from '@modules/admin'
import { AuditModule } from '@modules/audit'
import { AuthModule } from '@modules/auth'
import { InvitesModule } from '@modules/invites'
import { LabelsModule } from '@modules/labels'
import { MembersModule } from '@modules/members'
import { PasswordResetModule } from '@modules/password-reset'
import { ProjectsModule } from '@modules/projects'
import { RealtimeModule } from '@modules/realtime'
import { SessionsModule } from '@modules/sessions'
import { StatusesModule } from '@modules/statuses'
import { SystemModule } from '@modules/system'
import { TasksModule } from '@modules/tasks'
import { TaskCommentsModule } from '@modules/tasks/comments'
import { TaskFeedModule } from '@modules/tasks/feed'
import { UsersModule } from '@modules/users'
import { WorkspacesModule } from '@modules/workspaces'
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
