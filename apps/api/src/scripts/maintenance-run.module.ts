import { Module } from '@nestjs/common'
import { MaintenanceTasksModule } from '@modules/platform/maintenance'
import { WorkspaceAccessModule } from '@modules/workspaces/access'
import { ConfigModule } from '@common/config'
import { EventsModule } from '@common/events'
import { PrismaModule } from '@common/prisma'
import { RedisModule } from '@common/redis'
import { StorageModule } from '@common/storage'

@Module({
  imports: [
    ConfigModule,
    EventsModule,
    PrismaModule,
    RedisModule,
    StorageModule,
    WorkspaceAccessModule,
    MaintenanceTasksModule,
  ],
})
export class MaintenanceRunModule {}
