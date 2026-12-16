import type { AdminJob } from '@atrium/shared'
import type { JobStatus } from '../../types'

export function getJobStatus({ lastRun, lastError }: AdminJob): JobStatus {
  if (lastError && (!lastRun || lastError.failedAt > lastRun.finishedAt)) {
    return 'failed'
  }

  return lastRun ? 'done' : 'never'
}
