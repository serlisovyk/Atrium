import type { TaskFieldHeldValue } from '../../types'

export function toHeldValue(value: string, updatedAt: string): TaskFieldHeldValue {
  return {
    original: value,
    current: value,
    updatedAt,
    sent: null,
    isConflicting: false,
  }
}
