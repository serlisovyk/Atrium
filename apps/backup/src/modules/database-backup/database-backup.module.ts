import { BullModule } from '@nestjs/bullmq'
import { Module } from '@nestjs/common'
import { BACKUP_QUEUE } from '@atrium/shared'
import { PostgresModule } from '@modules/postgres'
import { DatabaseBackupScheduleService } from './database-backup-schedule.service'
import { DatabaseBackupService } from './database-backup.service'
import { DatabaseBackupProcessor } from './database-backup.processor'

@Module({
  imports: [BullModule.registerQueue({ name: BACKUP_QUEUE }), PostgresModule],
  providers: [
    DatabaseBackupService,
    DatabaseBackupProcessor,
    DatabaseBackupScheduleService,
  ],
})
export class DatabaseBackupModule {}
