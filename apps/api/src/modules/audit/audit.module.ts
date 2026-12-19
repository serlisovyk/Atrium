import { Module } from '@nestjs/common'
import { UsersModule } from '@modules/identity/users'
import { AuditService } from './audit.service'
import { AuditRepository } from './audit.repository'

@Module({
  imports: [UsersModule],
  providers: [AuditRepository, AuditService],
  exports: [AuditService],
})
export class AuditModule {}
