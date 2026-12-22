import type { Job } from 'bullmq'

export interface FileRemovalJobData {
  workspaceId: string
}

export interface ReleasedFileRemovalJobData {
  fileId: string
}

export type FileRemovalJob = Pick<
  Job<FileRemovalJobData | ReleasedFileRemovalJobData>,
  'name' | 'data'
>
