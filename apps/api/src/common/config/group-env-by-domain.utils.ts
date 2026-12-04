export function groupEnvByDomain(source: Record<string, unknown>) {
  return {
    app: {
      NODE_ENV: source.NODE_ENV,
      PORT: source.PORT,
    },
    database: {
      DATABASE_URL: source.DATABASE_URL,
    },
  }
}
