import type { AdminJob } from '@atrium/shared'
import type { JobRunState, JobRuns } from '../../types'
import { getJobSignature } from '../get-job-signature'

export function getJobRunState(job: AdminJob, runs: JobRuns): JobRunState {
  const run = runs[job.name]

  if (run?.signature !== getJobSignature(job)) return 'idle'

  return run.isStale ? 'stale' : 'running'
}
