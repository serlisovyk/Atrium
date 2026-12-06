import { Module } from '@nestjs/common'
import { AuditModule } from '@modules/audit'
import { MembersController } from './members.controller'
import { MembersService } from './members.service'

@Module({
  imports: [AuditModule],
  controllers: [MembersController],
  providers: [MembersService],
})
export class MembersModule {}
