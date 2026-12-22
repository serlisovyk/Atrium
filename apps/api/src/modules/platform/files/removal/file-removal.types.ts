import type { Job } from 'bullmq'

export interface FileRemovalJobData {
  workspaceId: string
}

export type FileRemovalJob = Pick<Job<FileRemovalJobData>, 'name' | 'data'>
