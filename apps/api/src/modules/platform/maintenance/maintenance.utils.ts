import type { JobResult } from '@atrium/shared'
import type {
  CleanupReport,
  DeadlineReminderReport,
  MaintenanceReport,
} from './maintenance.types'

export function formatCleanupReport(report: CleanupReport): string {
  const { refreshTokens, invites, passwordResetLinks } = report

  return `Deleted expired records: refresh_tokens=${refreshTokens}, invites=${invites}, password_reset_links=${passwordResetLinks}`
}

export function formatStoppedTimers(count: number): string {
  return `Stopped forgotten timers: ${count}`
}

export function formatPurgedTasks(count: number): string {
  return `Purged trashed tasks: ${count}`
}

export function formatAbandonedUploads(count: number): string {
  return `Removed abandoned uploads: ${count}`
}

export function formatOrphanedFiles(count: number): string {
  return `Removed files of deleted workspaces: ${count}`
}

export function formatDeadlineReminders(report: DeadlineReminderReport): string {
  return `Sent deadline reminders: due_soon=${report.dueSoon}, overdue=${report.overdue}`
}

export function formatMaintenanceReport(report: MaintenanceReport): string {
  const {
    cleanup,
    stoppedTimers,
    purgedTasks,
    abandonedUploads,
    orphanedFiles,
    deadlineReminders,
  } = report

  return [
    formatCleanupReport(cleanup),
    formatStoppedTimers(stoppedTimers),
    formatPurgedTasks(purgedTasks),
    formatAbandonedUploads(abandonedUploads),
    formatOrphanedFiles(orphanedFiles),
    formatDeadlineReminders(deadlineReminders),
  ].join('\n')
}

export function toCleanupResult(report: CleanupReport): JobResult {
  return { summary: formatCleanupReport(report), counts: { ...report } }
}

export function toStoppedTimersResult(count: number): JobResult {
  return { summary: formatStoppedTimers(count), counts: { timers: count } }
}

export function toPurgedTasksResult(count: number): JobResult {
  return { summary: formatPurgedTasks(count), counts: { tasks: count } }
}

export function toAbandonedUploadsResult(count: number): JobResult {
  return { summary: formatAbandonedUploads(count), counts: { files: count } }
}

export function toOrphanedFilesResult(count: number): JobResult {
  return { summary: formatOrphanedFiles(count), counts: { files: count } }
}

export function toDeadlineRemindersResult(
  report: DeadlineReminderReport,
): JobResult {
  return { summary: formatDeadlineReminders(report), counts: { ...report } }
}
