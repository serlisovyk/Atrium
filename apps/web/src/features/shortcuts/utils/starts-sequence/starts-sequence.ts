import type { Shortcut } from '../../types'
import { matchStep } from '../match-step'

export function startsSequence(
  event: KeyboardEvent,
  shortcuts: readonly Shortcut[],
) {
  return shortcuts.some(
    ({ steps }) => steps.length > 1 && matchStep(event, steps[0]),
  )
}
