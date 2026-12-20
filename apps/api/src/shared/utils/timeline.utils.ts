import type { DayStep } from '@shared/types'

export function toValueOn<Value, Step extends DayStep>(
  initial: Value,
  steps: readonly Step[],
  day: string,
  toValue: (step: Step) => Value,
): Value {
  let value = initial

  for (const step of steps) {
    if (step.day <= day) value = toValue(step)
  }

  return value
}
