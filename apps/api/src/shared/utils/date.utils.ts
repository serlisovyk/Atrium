import { DATE_ONLY_LENGTH } from '@shared/constants'

export function toDateOnly(date: Date): string
export function toDateOnly(date: Date | null): string | null
export function toDateOnly(date: Date | null): string | null {
  if (date === null) return null

  return date.toISOString().slice(0, DATE_ONLY_LENGTH)
}
