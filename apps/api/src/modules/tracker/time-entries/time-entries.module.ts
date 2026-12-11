import { Module } from '@nestjs/common'
import { TimeEntriesService } from './time-entries.service'

@Module({
  providers: [TimeEntriesService],
  exports: [TimeEntriesService],
})
export class TimeEntriesModule {}
