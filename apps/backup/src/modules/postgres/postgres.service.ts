import { Injectable } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { getEnv, type AppEnv } from '@common/config'
import { CommandService } from './command.service'
import {
  parseClientMajor,
  parseServerMajor,
  toCleanError,
  toPgEnv,
} from './postgres.utils'
import {
  DUMP_ARGS,
  PG_DUMP_COMMAND,
  PSQL_COMMAND,
  SERVER_VERSION_ARGS,
  VERSION_ARGS,
} from './postgres.constants'

@Injectable()
export class PostgresService {
  constructor(
    private readonly commandService: CommandService,
    private readonly configService: ConfigService<AppEnv, true>,
  ) {}

  async assertClientCoversServer(): Promise<void> {
    const client = parseClientMajor(
      await this.execute(PG_DUMP_COMMAND, VERSION_ARGS),
    )
    const server = parseServerMajor(
      await this.execute(PSQL_COMMAND, SERVER_VERSION_ARGS),
    )

    if (client < server) {
      throw new Error(
        `pg_dump ${client} is older than the PostgreSQL server ${server}: install the client of major ${server} or newer`,
      )
    }
  }

  async dump(file: string, signal: AbortSignal): Promise<void> {
    await this.execute(PG_DUMP_COMMAND, [...DUMP_ARGS, `--file=${file}`], signal)
  }

  private async execute(
    command: string,
    args: string[],
    signal?: AbortSignal,
  ): Promise<string> {
    const url = getEnv(this.configService, 'database.url')

    try {
      return await this.commandService.run(command, args, toPgEnv(url), signal)
    } catch (error) {
      throw toCleanError(error, url)
    }
  }
}
