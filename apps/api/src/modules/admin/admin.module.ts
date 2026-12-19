import { Module } from '@nestjs/common'
import { AdminAccountsModule } from '@modules/admin/accounts'
import { JobsModule } from '@modules/admin/jobs'

@Module({
  imports: [AdminAccountsModule, JobsModule],
})
export class AdminModule {}
