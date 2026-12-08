import { Module } from '@nestjs/common'
import { AuditModule } from '@modules/audit'
import { TaskHistoryModule } from '@modules/task-history'
import { MembersController } from './members.controller'
import { MembersService } from './members.service'

@Module({
  imports: [AuditModule, TaskHistoryModule],
  controllers: [MembersController],
  providers: [MembersService],
})
export class MembersModule {}
