import type { Job } from 'bullmq'

export interface FileRemovalJobData {
  workspaceId: string
}

export interface ReleasedFileRemovalJobData {
  fileId: string
}

export type DetachedFilesRemovalJobData = Record<string, never>

export type AnyFileRemovalJobData =
  FileRemovalJobData | ReleasedFileRemovalJobData | DetachedFilesRemovalJobData

export type FileRemovalJob = Pick<Job<AnyFileRemovalJobData>, 'name' | 'data'>
