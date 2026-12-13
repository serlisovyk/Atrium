import { VALUE_SEPARATOR } from '@atrium/shared'

export function splitFilterValue(value: string | undefined) {
  if (value === undefined) return []

  return value.split(VALUE_SEPARATOR).filter(Boolean)
}

export function joinFilterValue(values: readonly string[]) {
  if (values.length === 0) return

  return values.join(VALUE_SEPARATOR)
}
