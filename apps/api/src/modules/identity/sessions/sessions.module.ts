import { Module } from '@nestjs/common'
import { SessionsService } from './sessions.service'
import { RefreshTokensRepository } from './refresh-tokens.repository'

@Module({
  providers: [RefreshTokensRepository, SessionsService],
  exports: [SessionsService],
})
export class SessionsModule {}
