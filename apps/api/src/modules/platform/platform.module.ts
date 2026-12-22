import { Module } from '@nestjs/common'
import { AuditModule } from '@modules/platform/audit'
import { FilesModule } from '@modules/platform/files'
import { MaintenanceModule } from '@modules/platform/maintenance'
import { RealtimeModule } from '@modules/platform/realtime'
import { SystemModule } from '@modules/platform/system'

@Module({
  imports: [
    SystemModule,
    AuditModule,
    FilesModule,
    RealtimeModule,
    MaintenanceModule,
  ],
})
export class PlatformModule {}
