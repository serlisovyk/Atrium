import type { Job } from 'bullmq'

export type BackupJob = Pick<Job, 'name'>

export interface DumpReport {
  file: string
  bytes: number
  durationMs: number
}
