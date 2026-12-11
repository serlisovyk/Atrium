import type { Task } from '@atrium/shared'
import type { TimeSummary } from '../../types'

const FULL_PERCENT = 100

export function getTimeSummary(task: Task): TimeSummary {
  const { spentMinutes, estimateMinutes } = task

  if (estimateMinutes === null) {
    return { spentMinutes, estimateMinutes, percent: null, overrunMinutes: 0 }
  }

  const share = (spentMinutes / estimateMinutes) * FULL_PERCENT

  return {
    spentMinutes,
    estimateMinutes,
    percent: Math.min(share, FULL_PERCENT),
    overrunMinutes: Math.max(spentMinutes - estimateMinutes, 0),
  }
}
