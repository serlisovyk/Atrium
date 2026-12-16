import type { AdminJob } from '@atrium/shared'
import type { JobRuns } from './job-runs.types'

export interface AdminJobsListProps {
  jobs: readonly AdminJob[]
  runs: JobRuns
  onQueued: (job: AdminJob) => void
  onRefresh: () => void
}
