import { Module } from '@nestjs/common'
import { DatabaseBackupModule } from '@modules/database-backup'
import { ConfigModule } from '@common/config'
import { LoggerModule } from '@common/logger'
import { QueueModule } from '@common/queue'

@Module({
  imports: [ConfigModule, LoggerModule, QueueModule, DatabaseBackupModule],
})
export class AppModule {}
