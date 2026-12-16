import type { AdminJob } from '@atrium/shared'

export function getJobSignature({ lastRun, lastError }: AdminJob) {
  return `${lastRun?.finishedAt ?? ''}|${lastError?.failedAt ?? ''}`
}
