import type { Job } from 'bullmq'

export type MaintenanceJob = Pick<Job, 'name'>

export interface CleanupReport {
  refreshTokens: number
  invites: number
  passwordResetLinks: number
}

export interface DeadlineReminderReport {
  dueSoon: number
  overdue: number
}

export interface MaintenanceReport {
  cleanup: CleanupReport
  stoppedTimers: number
  purgedTasks: number
  abandonedUploads: number
  orphanedFiles: number
  deadlineReminders: DeadlineReminderReport
}
