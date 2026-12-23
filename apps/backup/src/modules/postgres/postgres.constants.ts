export const NO_CLIENT_VERSION_MESSAGE = 'pg_dump --version answered no version'

export const NO_SERVER_VERSION_MESSAGE = 'The server answered no server_version_num'

export const PG_DUMP_COMMAND = 'pg_dump'

export const PSQL_COMMAND = 'psql'

export const VERSION_ARGS = ['--version']

export const SERVER_VERSION_ARGS = [
  '--no-password',
  '--no-psqlrc',
  '--tuples-only',
  '--no-align',
  '--command=SHOW server_version_num',
]

export const DUMP_ARGS = ['--no-password', '--format=custom']

export const DEFAULT_POSTGRES_PORT = '5432'

export const CONNECT_TIMEOUT_SECONDS = '10'

export const SERVER_VERSION_FACTOR = 10_000

export const STDERR_LIMIT = 4000

export const CLIENT_VERSION_PATTERN = /\(PostgreSQL\) (\d+)/

export const URL_CREDENTIALS_PATTERN = /(postgres(?:ql)?:\/\/)[^\s/]+@/g

export const BRACKETS_PATTERN = /^\[|\]$/g

export const REDACTED = '[redacted]'

export const PG_QUERY_VARIABLES = [
  ['host', 'PGHOST'],
  ['sslmode', 'PGSSLMODE'],
  ['sslrootcert', 'PGSSLROOTCERT'],
  ['sslcert', 'PGSSLCERT'],
  ['sslkey', 'PGSSLKEY'],
  ['connect_timeout', 'PGCONNECT_TIMEOUT'],
] as const

export const PG_CLIENT_CHECK = Symbol('PG_CLIENT_CHECK')
