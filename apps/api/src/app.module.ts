import { Module } from '@nestjs/common'
import { ActivityModule } from '@modules/activity'
import { AdminModule } from '@modules/admin'
import { IdentityModule } from '@modules/identity'
import { PlatformModule } from '@modules/platform'
import { TrackerModule } from '@modules/tracker'
import { WorkspacesGroupModule } from '@modules/workspaces'
import { ConfigModule } from '@common/config'
import { EventsModule } from '@common/events'
import { LoggerModule } from '@common/logger'
import { PrismaModule } from '@common/prisma'
import { QueueModule } from '@common/queue'
import { RedisModule } from '@common/redis'
import { StorageModule } from '@common/storage'
import { REQUEST_LOG_PATHS } from './app.constants'

@Module({
  imports: [
    ConfigModule,
    LoggerModule.forRoot(REQUEST_LOG_PATHS),
    EventsModule,
    PrismaModule,
    RedisModule,
    StorageModule,
    QueueModule,
    PlatformModule,
    IdentityModule,
    WorkspacesGroupModule,
    TrackerModule,
    ActivityModule,
    AdminModule,
  ],
})
export class AppModule {}
