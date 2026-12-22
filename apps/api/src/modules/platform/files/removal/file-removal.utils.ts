import type { JobResult } from '@atrium/shared'

export function toFileRemovalResult(count: number): JobResult {
  return {
    summary: `Removed files of a deleted workspace: ${count}`,
    counts: { files: count },
  }
}

export function toReleasedRemovalResult(count: number): JobResult {
  return {
    summary: `Removed released files: ${count}`,
    counts: { files: count },
  }
}

export function toDetachedRemovalResult(count: number): JobResult {
  return {
    summary: `Removed files of deleted attachments: ${count}`,
    counts: { files: count },
  }
}
