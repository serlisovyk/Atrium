import type { TaskFieldHeldValue } from '../../types'

export function toConflictValue(
  held: TaskFieldHeldValue,
  value: string,
  updatedAt: string,
): TaskFieldHeldValue {
  return { ...held, original: value, updatedAt, sent: null, isConflicting: true }
}
