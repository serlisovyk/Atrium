import { toNameKey } from '@shared/utils'

export function toOptionalNameKey(name: string | undefined): string | undefined {
  if (name === undefined) return

  return toNameKey(name)
}

export function getUnknownLabelMessage(name: string): string {
  return `The project has no label named "${name}"`
}
