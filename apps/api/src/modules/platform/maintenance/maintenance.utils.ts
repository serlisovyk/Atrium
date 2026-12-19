import type { JobResult } from '@atrium/shared'
import type { CleanupReport, MaintenanceReport } from './maintenance.types'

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

export function formatMaintenanceReport(report: MaintenanceReport): string {
  const { cleanup, stoppedTimers, purgedTasks } = report

  return [
    formatCleanupReport(cleanup),
    formatStoppedTimers(stoppedTimers),
    formatPurgedTasks(purgedTasks),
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
