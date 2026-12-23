import { CommandService } from '@modules/postgres/command.service'
import { toPgEnv } from '@modules/postgres/postgres.utils'

const commandService = new CommandService()

export function withDatabaseName(databaseUrl: string, name: string): string {
  const url = new URL(databaseUrl)
  url.pathname = `/${name}`

  return url.toString()
}

export function runSql(databaseUrl: string, sql: string): Promise<string> {
  return commandService.run(
    'psql',
    ['--no-psqlrc', '--tuples-only', '--no-align', `--command=${sql}`],
    toPgEnv(databaseUrl),
  )
}

export function listDump(file: string): Promise<string> {
  return commandService.run('pg_restore', ['--list', file], {})
}

export function restoreDump(
  file: string,
  databaseUrl: string,
  name: string,
): Promise<string> {
  return commandService.run(
    'pg_restore',
    ['--exit-on-error', `--dbname=${name}`, file],
    toPgEnv(databaseUrl),
  )
}
