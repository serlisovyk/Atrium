export function getNextValue<Value extends string>(
  values: readonly Value[],
  current: string,
) {
  const index = values.findIndex((value) => value === current)

  return values[(index + 1) % values.length]
}
