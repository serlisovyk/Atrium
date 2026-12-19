import { Module } from '@nestjs/common'
import { AuditModule } from '@modules/platform/audit'
import { MaintenanceModule } from '@modules/platform/maintenance'
import { RealtimeModule } from '@modules/platform/realtime'
import { SystemModule } from '@modules/platform/system'

@Module({
  imports: [SystemModule, AuditModule, RealtimeModule, MaintenanceModule],
})
export class PlatformModule {}
