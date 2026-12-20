import { toNameKey } from '@shared/utils'

export function toOptionalNameKey(name: string | undefined): string | undefined {
  if (name === undefined) return

  return toNameKey(name)
}
