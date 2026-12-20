import {
  createTaskRequestSchema,
  DEFAULT_STATUSES,
  type CreateTaskRequest,
  type Language,
} from '@atrium/shared'
import { MS_PER_DAY } from '@shared/constants'
import {
  CLOSED_SAMPLE_STATUSES,
  DATE_ONLY_LENGTH,
  SAMPLE_KEYS,
  SAMPLE_OPEN_STATUS,
  SAMPLE_STATUS_INDEX,
} from './sample-project.constants'
import type { SampleIds, SampleStatus, SampleTaskSpec } from './sample-project.types'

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

export function isClosedSampleStatus(status: SampleStatus): boolean {
  return CLOSED_SAMPLE_STATUSES.includes(status)
}

function takeParentId(
  tasks: ReadonlyMap<string, string>,
  parent: string | undefined,
): string | undefined {
  if (!parent) return

  return takeId(tasks, parent)
}

export function toSampleTaskRequest(
  spec: SampleTaskSpec,
  ids: SampleIds,
): CreateTaskRequest {
  const { title, description, status, priority, dueDay, estimate, labels, parent } =
    spec

  const { userId, language } = ids

  const createdStatus = isClosedSampleStatus(status) ? SAMPLE_OPEN_STATUS : status

  return createTaskRequestSchema.parse({
    title,
    description,
    priority,
    assigneeId: userId,
    dueDate: toSampleDueDate(dueDay),
    estimateMinutes: estimate,
    parentId: takeParentId(ids.tasks, parent),
    statusId: takeId(ids.statuses, toSampleStatusName(language, createdStatus)),
    labelIds: labels?.map((name) => takeId(ids.labels, name)),
  })
}
