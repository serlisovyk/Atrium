import { Module } from '@nestjs/common'
import { AuditModule } from '@modules/audit'
import { IdentityModule } from '@modules/identity/identity.module'
import { JobsModule } from '@modules/jobs'
import { MaintenanceModule } from '@modules/maintenance'
import { NotificationsModule } from '@modules/notifications'
import { NotificationsListenersModule } from '@modules/notifications/listeners'
import { RealtimeModule } from '@modules/realtime'
import { RealtimeListenersModule } from '@modules/realtime/listeners'
import { SavedModule } from '@modules/saved'
import { SystemModule } from '@modules/system'
import { TrackerModule } from '@modules/tracker/tracker.module'
import { WorkspacesGroupModule } from '@modules/workspaces/workspaces-group.module'
import { ConfigModule } from '@common/config'
import { EventsModule } from '@common/events'
import { LoggerModule } from '@common/logger'
import { PrismaModule } from '@common/prisma'
import { QueueModule } from '@common/queue'
import { RedisModule } from '@common/redis'
import { REQUEST_LOG_PATHS } from './app.constants'

@Module({
  imports: [
    ConfigModule,
    LoggerModule.forRoot(REQUEST_LOG_PATHS),
    EventsModule,
    PrismaModule,
    RedisModule,
    QueueModule,
    SystemModule,
    IdentityModule,
    WorkspacesGroupModule,
    TrackerModule,
    AuditModule,
    RealtimeModule,
    RealtimeListenersModule,
    NotificationsModule,
    NotificationsListenersModule,
    SavedModule,
    MaintenanceModule,
    JobsModule,
  ],
})
export class AppModule {}
