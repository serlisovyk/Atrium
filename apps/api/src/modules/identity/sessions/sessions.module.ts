import { Module } from '@nestjs/common'
import { SessionsService } from './sessions.service'
import { SessionsRepository } from './sessions.repository'

@Module({
  providers: [SessionsRepository, SessionsService],
  exports: [SessionsService],
})
export class SessionsModule {}
