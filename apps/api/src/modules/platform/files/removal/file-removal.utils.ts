import type { JobResult } from '@atrium/shared'

export function toFileRemovalResult(count: number): JobResult {
  return {
    summary: `Removed files of a deleted workspace: ${count}`,
    counts: { files: count },
  }
}
