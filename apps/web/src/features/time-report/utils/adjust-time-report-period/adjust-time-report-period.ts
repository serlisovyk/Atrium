import type { TimeReportDays } from '@atrium/shared'
import { LONGEST_GAP_DAYS } from '../../constants'
import type { PeriodEdit } from '../../types'
import { shiftDay } from '../shift-day'

function moveEnd(from: string, to: string): TimeReportDays {
  const furthest = shiftDay(from, LONGEST_GAP_DAYS)

  const end = [from, to, furthest].sort()[1] ?? to

  return { from, to: end }
}

function moveStart(from: string, to: string): TimeReportDays {
  const earliest = shiftDay(to, -LONGEST_GAP_DAYS)

  const start = [earliest, from, to].sort()[1] ?? from

  return { from: start, to }
}

export function adjustTimeReportPeriod(
  period: TimeReportDays,
  edit: PeriodEdit,
): TimeReportDays {
  const { field, value } = edit

  if (field === 'from') return moveEnd(value, period.to)

  return moveStart(period.from, value)
}
