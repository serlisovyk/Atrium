import { Module } from '@nestjs/common'
import { AuditModule } from '@modules/platform/audit'
import { AccessTokensController } from './access-tokens.controller'
import { AccessTokensService } from './access-tokens.service'
import { AccessTokensRepository } from './access-tokens.repository'

@Module({
  imports: [AuditModule],
  controllers: [AccessTokensController],
  providers: [AccessTokensRepository, AccessTokensService],
  exports: [AccessTokensService],
})
export class AccessTokensModule {}
