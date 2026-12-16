import type { AdminJob } from '@atrium/shared'
import type { JobRunState } from './job-run-state.types'

export interface AdminJobItemProps {
  job: AdminJob
  runState: JobRunState
  onQueued: (job: AdminJob) => void
  onRefresh: () => void
}
