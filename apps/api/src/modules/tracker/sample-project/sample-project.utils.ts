import { DEFAULT_STATUSES, type Language } from '@atrium/shared'
import { MS_PER_DAY } from '@shared/constants'
import { SAMPLE_KEYS, SAMPLE_STATUS_INDEX } from './sample-project.constants'
import type { SampleStatus } from './sample-project.types'

const DATE_ONLY_LENGTH = 10

export function toFreeSampleKeys(taken: readonly string[]): string[] {
  return SAMPLE_KEYS.filter((key) => !taken.includes(key))
}

export function toSampleStatusName(
  language: Language,
  status: SampleStatus,
): string {
  return DEFAULT_STATUSES[language][SAMPLE_STATUS_INDEX[status]].name
}

export function toSampleDueDate(
  day: number | undefined,
  now: Date = new Date(),
): string | undefined {
  if (day === undefined) return

  return new Date(now.getTime() + day * MS_PER_DAY)
    .toISOString()
    .slice(0, DATE_ONLY_LENGTH)
}
