import type { AdminJob } from '@atrium/shared'

export interface RunAdminJobOptions {
  job: AdminJob
  onQueued: (job: AdminJob) => void
}
