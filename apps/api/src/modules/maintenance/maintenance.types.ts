import type { Job } from 'bullmq'

export type JobName = Pick<Job, 'name'>

export type JobAttempt = Pick<Job, 'name' | 'id' | 'attemptsMade' | 'opts'>

export interface CleanupReport {
  refreshTokens: number
  invites: number
  passwordResetLinks: number
}

export interface MaintenanceReport {
  cleanup: CleanupReport
  stoppedTimers: number
  purgedTasks: number
}
