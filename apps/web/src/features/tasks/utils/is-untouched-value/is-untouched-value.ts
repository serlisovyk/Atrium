import type { TaskFieldHeldValue } from '../../types'

export function isUntouchedValue(held: TaskFieldHeldValue) {
  const { original, current, sent, isConflicting } = held

  return sent === null && !isConflicting && current === original
}
