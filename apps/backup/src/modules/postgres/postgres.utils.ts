import {
  BRACKETS_PATTERN,
  CLIENT_VERSION_PATTERN,
  CONNECT_TIMEOUT_SECONDS,
  DEFAULT_POSTGRES_PORT,
  NO_CLIENT_VERSION_MESSAGE,
  NO_SERVER_VERSION_MESSAGE,
  PG_QUERY_VARIABLES,
  REDACTED,
  SERVER_VERSION_FACTOR,
  URL_CREDENTIALS_PATTERN,
} from './postgres.constants'
import type { ClientVersionCheck, PgEnv } from './postgres.types'

export function toPgEnv(databaseUrl: string): PgEnv {
  const url = new URL(databaseUrl)
  const env: PgEnv = {
    PGHOST: url.hostname.replace(BRACKETS_PATTERN, ''),
    PGPORT: url.port || DEFAULT_POSTGRES_PORT,
    PGCONNECT_TIMEOUT: CONNECT_TIMEOUT_SECONDS,
  }
  const database = decodeURIComponent(url.pathname.slice(1))

  if (url.username) env.PGUSER = decodeURIComponent(url.username)

  if (url.password) env.PGPASSWORD = decodeURIComponent(url.password)

  if (database) env.PGDATABASE = database

  for (const [parameter, variable] of PG_QUERY_VARIABLES) {
    const value = url.searchParams.get(parameter)

    if (value) env[variable] = value
  }

  return env
}

export function parseClientMajor(output: string): number {
  const major = CLIENT_VERSION_PATTERN.exec(output)?.[1]

  if (!major) throw new Error(NO_CLIENT_VERSION_MESSAGE)

  return Number(major)
}

export function parseServerMajor(output: string): number {
  const version = Number(output.trim())

  if (!version) throw new Error(NO_SERVER_VERSION_MESSAGE)

  return Math.floor(version / SERVER_VERSION_FACTOR)
}

export function cleanSecrets(text: string, databaseUrl: string): string {
  const { password } = new URL(databaseUrl)
  let cleaned = text.replace(URL_CREDENTIALS_PATTERN, `$1${REDACTED}@`)

  if (!password) return cleaned

  for (const secret of [password, decodeURIComponent(password)]) {
    cleaned = cleaned.replaceAll(secret, REDACTED)
  }

  return cleaned
}

export function toCleanError(error: unknown, databaseUrl: string): Error {
  const reason = error instanceof Error ? error.message : String(error)

  return new Error(cleanSecrets(reason, databaseUrl))
}

export function checkClientVersion(service: ClientVersionCheck): Promise<void> {
  return service.assertClientCoversServer()
}
