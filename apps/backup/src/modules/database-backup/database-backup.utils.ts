import type { JobResult } from '@atrium/shared'
import {
  DUMP_FILE_PREFIX,
  DUMP_FILE_SUFFIX,
  MILLISECONDS_PATTERN,
  PARTIAL_FILE_SUFFIX,
} from './database-backup.constants'
import type { DumpReport } from './database-backup.types'

export function toDumpFileName(time: Date): string {
  const stamp = time
    .toISOString()
    .replace(MILLISECONDS_PATTERN, '')
    .replaceAll(':', '-')

  return `${DUMP_FILE_PREFIX}${stamp}${DUMP_FILE_SUFFIX}`
}

export function isPartialDump(file: string): boolean {
  const suffix = `${DUMP_FILE_SUFFIX}${PARTIAL_FILE_SUFFIX}`

  return file.startsWith(DUMP_FILE_PREFIX) && file.endsWith(suffix)
}

export function formatDumpReport(report: DumpReport): string {
  const { file, bytes, durationMs } = report

  return `Database dumped to ${file}: ${bytes} bytes in ${durationMs} ms`
}

export function toDumpResult(report: DumpReport): JobResult {
  const { bytes, durationMs } = report

  return { summary: formatDumpReport(report), counts: { bytes, durationMs } }
}
