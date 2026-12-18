import { DEFAULT_STATUSES, type Language } from '@atrium/shared'
import { MS_PER_DAY } from '@shared/constants'
import {
  DATE_ONLY_LENGTH,
  SAMPLE_KEYS,
  SAMPLE_STATUS_INDEX,
} from './sample-project.constants'
import type { SampleStatus } from './sample-project.types'

export function takeId(ids: ReadonlyMap<string, string>, name: string): string {
  const id = ids.get(name)

  if (!id) throw new Error(`The sample "${name}" does not exist`)

  return id
}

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
