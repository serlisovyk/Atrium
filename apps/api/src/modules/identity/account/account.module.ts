import { Module } from '@nestjs/common'
import { DeletedUsersModule } from '@modules/identity/auth/deleted-users'
import { SessionsModule } from '@modules/identity/sessions'
import { UsersModule } from '@modules/identity/users'
import { AuditModule } from '@modules/platform/audit'
import { FileAssignmentModule } from '@modules/platform/files/assignment'
import { WorkspacesModule } from '@modules/workspaces/workspaces'
import { ThrottlerModule } from '@common/throttler'
import { AccountController } from './account.controller'
import { AccountMcp } from './account.mcp'
import { AccountDeletionService } from './account-deletion.service'
import { AccountService } from './account.service'

@Module({
  imports: [
    ThrottlerModule,
    AuditModule,
    FileAssignmentModule,
    SessionsModule,
    UsersModule,
    WorkspacesModule,
    DeletedUsersModule,
  ],
  controllers: [AccountController],
  providers: [AccountService, AccountDeletionService, AccountMcp],
})
export class AccountModule {}
