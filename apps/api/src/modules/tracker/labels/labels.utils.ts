export function toNameKey(name: string): string {
  return name.toLowerCase()
}

export function toOptionalNameKey(name: string | undefined): string | undefined {
  if (name === undefined) return

  return toNameKey(name)
}
