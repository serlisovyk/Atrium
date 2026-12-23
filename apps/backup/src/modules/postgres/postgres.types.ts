export type PgEnv = Record<string, string>

export interface ClientVersionCheck {
  assertClientCoversServer(): Promise<void>
}
