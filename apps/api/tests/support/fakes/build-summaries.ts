import type { UserSummary } from '@modules/identity/users'

export function buildSummaries(
  names: readonly (readonly [string, string])[],
): Map<string, UserSummary> {
  return new Map(
    names.map(([id, name]) => [
      id,
      { id, name, email: `${name.toLowerCase()}@example.com`, avatarUrl: null },
    ]),
  )
}
