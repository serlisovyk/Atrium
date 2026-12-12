import { Module } from '@nestjs/common'
import { UsersModule } from '@modules/identity/users'
import { TimeEntriesService } from './time-entries.service'

@Module({
  imports: [UsersModule],
  providers: [TimeEntriesService],
  exports: [TimeEntriesService],
})
export class TimeEntriesModule {}
