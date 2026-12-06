import { Module } from '@nestjs/common'
import { ConfigModule } from '@common/config'
import { PrismaModule } from '@common/prisma'
import { AccountModule } from '@modules/account'
import { AdminModule } from '@modules/admin'
import { AuditModule } from '@modules/audit'
import { AuthModule } from '@modules/auth'
import { InvitesModule } from '@modules/invites'
import { MembersModule } from '@modules/members'
import { PasswordResetModule } from '@modules/password-reset'
import { SessionsModule } from '@modules/sessions'
import { SystemModule } from '@modules/system'
import { UsersModule } from '@modules/users'
import { WorkspacesModule } from '@modules/workspaces'

@Module({
  imports: [
    ConfigModule,
    PrismaModule,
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
    PasswordResetModule,
  ],
})
export class AppModule {}
