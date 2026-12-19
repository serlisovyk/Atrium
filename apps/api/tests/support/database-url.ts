export function withDatabaseName(databaseUrl: string, name: string): string {
  const url = new URL(databaseUrl)

  url.pathname = `/${name}`

  return url.toString()
}
