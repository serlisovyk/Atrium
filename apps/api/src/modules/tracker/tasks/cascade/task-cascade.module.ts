import { Module } from '@nestjs/common'
import { TaskHistoryModule } from '../history'
import { TaskCascadeService } from './task-cascade.service'

@Module({
  imports: [TaskHistoryModule],
  providers: [TaskCascadeService],
  exports: [TaskCascadeService],
})
export class TaskCascadeModule {}
