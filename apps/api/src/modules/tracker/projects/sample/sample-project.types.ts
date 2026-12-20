import type { Language, StatusColor, TaskPriority } from '@atrium/shared'
import type { WorkspaceContext } from '@modules/workspaces/access'
import type { SAMPLE_STATUS_INDEX } from './sample-project.constants'

export type SampleStatus = keyof typeof SAMPLE_STATUS_INDEX

export interface SampleLabelSpec {
  name: string
  color: StatusColor
}

export interface SampleTaskSpec {
  title: string
  description: string
  status: SampleStatus
  priority: TaskPriority
  dueDay?: number
  estimate?: number
  labels?: readonly string[]
  parent?: string
}

export interface SampleContent {
  name: string
  description: string
  labels: readonly SampleLabelSpec[]
  tasks: readonly SampleTaskSpec[]
}

export interface SampleIds {
  userId: string
  language: Language
  statuses: ReadonlyMap<string, string>
  labels: ReadonlyMap<string, string>
  tasks: Map<string, string>
}

export interface SampleScope {
  context: WorkspaceContext
  userId: string
  key: string
}
