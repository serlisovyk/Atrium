import { useState } from 'react'
import { advanceRowMotion } from '../../utils/advance-row-motion'
import type { RowMotion, RowMotionOptions, RowMotionState } from '../types'

export function useRowMotion({ ids, scope = '' }: RowMotionOptions) {
  const [state, setState] = useState<RowMotionState>({
    scope,
    knownIds: null,
    isStaggered: false,
    isRebasing: false,
  })

  const current = ids ? advanceRowMotion(state, ids, scope) : state

  if (current !== state) setState(current)

  const getRowMotion = (id: string): RowMotion | undefined => {
    const { knownIds, isStaggered } = current

    if (knownIds === null) return
    if (!knownIds.has(id)) return 'new'
    if (isStaggered) return 'enter'
  }

  return { getRowMotion }
}
