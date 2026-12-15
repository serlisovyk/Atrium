import { Module } from '@nestjs/common'
import { TaskHistoryModule } from '../history'
import { TaskCascadeService } from './task-cascade.service'
import { TaskCascadeRepository } from './task-cascade.repository'

@Module({
  imports: [TaskHistoryModule],
  providers: [TaskCascadeRepository, TaskCascadeService],
  exports: [TaskCascadeService],
})
export class TaskCascadeModule {}
