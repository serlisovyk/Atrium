import { Module } from '@nestjs/common'
import { UsersModule } from '@modules/identity/users'
import { AuditService } from './audit.service'
import { AuditEventsRepository } from './audit-events.repository'

@Module({
  imports: [UsersModule],
  providers: [AuditEventsRepository, AuditService],
  exports: [AuditService],
})
export class AuditModule {}
