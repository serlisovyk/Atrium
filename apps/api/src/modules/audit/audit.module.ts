import { Module } from '@nestjs/common'
import { UsersModule } from '@modules/identity/users'
import { AuditService } from './audit.service'

@Module({
  imports: [UsersModule],
  providers: [AuditService],
  exports: [AuditService],
})
export class AuditModule {}
