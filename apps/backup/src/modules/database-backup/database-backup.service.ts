import { mkdir, readdir, rename, rm, stat } from 'node:fs/promises'
import { join } from 'node:path'
import { Injectable, Logger, type OnModuleDestroy } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { PostgresService } from '@modules/postgres'
import { getEnv, type AppEnv } from '@common/config'
import {
  formatDumpReport,
  isPartialDump,
  toDumpFileName,
} from './database-backup.utils'
import { PARTIAL_FILE_SUFFIX } from './database-backup.constants'
import type { DumpReport } from './database-backup.types'

@Injectable()
export class DatabaseBackupService implements OnModuleDestroy {
  private readonly logger = new Logger(DatabaseBackupService.name)

  private readonly shutdown = new AbortController()

  constructor(
    private readonly postgresService: PostgresService,
    private readonly configService: ConfigService<AppEnv, true>,
  ) {}

  onModuleDestroy(): void {
    this.shutdown.abort()
  }

  async dumpDatabase(): Promise<DumpReport> {
    const directory = getEnv(this.configService, 'backup.directory')

    await mkdir(directory, { recursive: true })
    await this.removePartialDumps(directory)

    const startedAt = Date.now()
    const file = toDumpFileName(new Date(startedAt))
    const target = join(directory, file)
    const partial = `${target}${PARTIAL_FILE_SUFFIX}`

    try {
      await this.postgresService.dump(partial, this.shutdown.signal)
      await rename(partial, target)
    } catch (error) {
      await rm(partial, { force: true })

      throw error
    }

    const { size } = await stat(target)
    const durationMs = Date.now() - startedAt
    const report = { file, bytes: size, durationMs }

    this.logger.log(formatDumpReport(report))

    return report
  }

  private async removePartialDumps(directory: string): Promise<void> {
    const files = await readdir(directory)

    for (const file of files.filter(isPartialDump)) {
      await rm(join(directory, file), { force: true })
    }
  }
}
