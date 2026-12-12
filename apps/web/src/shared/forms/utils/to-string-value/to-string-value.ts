export function toStringValue(value: unknown) {
  return typeof value === 'string' ? value : ''
}
