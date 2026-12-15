import { BullModule } from '@nestjs/bullmq'
import { Module } from '@nestjs/common'
import { MaintenanceTasksModule } from './maintenance-tasks.module'
import { MaintenanceScheduleService } from './maintenance-schedule.service'
import { MAINTENANCE_QUEUE } from './maintenance.constants'
import { MaintenanceProcessor } from './maintenance.processor'

@Module({
  imports: [
    BullModule.registerQueue({ name: MAINTENANCE_QUEUE }),
    MaintenanceTasksModule,
  ],
  providers: [MaintenanceProcessor, MaintenanceScheduleService],
})
export class MaintenanceModule {}
