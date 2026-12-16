import { MS_PER_DAY } from '@shared/constants'

export function getDaysUntilPurge(purgeAt: string, now: number): number {
  const days = Math.ceil((Date.parse(purgeAt) - now) / MS_PER_DAY)

  return Math.max(0, days)
}
