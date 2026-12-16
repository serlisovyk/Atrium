import { MS_PER_DAY } from '@shared/constants'

export function getDaysLeft(endDate: string, today: string) {
  const difference = Date.parse(endDate) - Date.parse(today)

  return Math.round(difference / MS_PER_DAY)
}
