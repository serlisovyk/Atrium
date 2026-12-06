import type { Shortcut } from '../../types'
import { matchStep } from '../match-step'

export function matchShortcut(
  event: KeyboardEvent,
  shortcuts: readonly Shortcut[],
  pendingCode: string | undefined,
) {
  return shortcuts.find(({ steps }) => {
    const [first, second] = steps

    if (steps.length === 1) return matchStep(event, first)

    const isContinued = first && 'code' in first && first.code === pendingCode

    return isContinued && matchStep(event, second)
  })
}
