import type { RowMotionState } from '../../hooks/types'

export function advanceRowMotion(
  state: RowMotionState,
  ids: readonly string[],
  scope: string,
): RowMotionState {
  const { knownIds } = state

  if (knownIds === null) {
    return { scope, knownIds: new Set(ids), isStaggered: true, isRebasing: false }
  }

  const isScopeChanged = scope !== state.scope
  const isRebasing = state.isRebasing || isScopeChanged
  const isSame = ids.length === knownIds.size && ids.every((id) => knownIds.has(id))

  if (!isRebasing) return state
  if (!isSame) {
    return { scope, knownIds: new Set(ids), isStaggered: false, isRebasing: false }
  }

  if (!isScopeChanged) return state

  return { ...state, scope, isRebasing }
}
