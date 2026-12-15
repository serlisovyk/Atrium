import { Module } from '@nestjs/common'
import { UsersModule } from '@modules/identity/users'
import { TimeEntriesService } from './time-entries.service'
import { TimeEntriesRepository } from './time-entries.repository'

@Module({
  imports: [UsersModule],
  providers: [TimeEntriesRepository, TimeEntriesService],
  exports: [TimeEntriesService],
})
export class TimeEntriesModule {}
