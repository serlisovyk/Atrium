import type { AnalyticsWeek } from '@atrium/shared'

export function toThroughputChart(
  weeks: readonly AnalyticsWeek[],
  language: string,
) {
  const formatter = new Intl.DateTimeFormat(language, {
    day: 'numeric',
    month: 'short',
    timeZone: 'UTC',
  })

  return {
    labels: weeks.map(({ weekStart }) => formatter.format(new Date(weekStart))),
    values: weeks.map(({ completed }) => completed),
  }
}
