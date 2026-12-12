import type { BurndownDay } from '@atrium/shared'

export function toBurndownChart(
  days: readonly BurndownDay[],
  today: string | null,
  language: string,
) {
  const formatter = new Intl.DateTimeFormat(language, {
    day: 'numeric',
    month: 'short',
    timeZone: 'UTC',
  })

  const todayIndex = days.findIndex(({ date }) => date === today)

  return {
    labels: days.map(({ date }) => formatter.format(new Date(date))),
    remaining: days.map(({ remaining }) => remaining),
    scope: days.map(({ scope }) => scope),
    ideal: days.map(({ ideal }) => ideal),
    todayIndex: todayIndex === -1 ? null : todayIndex,
  }
}
