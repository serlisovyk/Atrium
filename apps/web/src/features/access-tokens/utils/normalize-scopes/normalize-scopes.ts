import type { AccessTokenScope } from '@atrium/shared'
import { ACCESS_TOKEN_AREAS } from '../../constants'

export function normalizeScopes(scopes: readonly AccessTokenScope[]) {
  const missingReads = ACCESS_TOKEN_AREAS.filter(({ read, write }) => {
    return scopes.includes(write) && !scopes.includes(read)
  }).map(({ read }) => read)

  return [...scopes, ...missingReads]
}
