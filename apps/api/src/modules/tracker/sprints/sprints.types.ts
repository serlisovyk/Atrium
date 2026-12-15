import type { Sprint } from '@atrium/shared'
import type { Prisma, SelectQuery } from '@common/prisma'
import type { SPRINT_REF_SELECT, SPRINT_SELECT } from './sprints.constants'

export type SprintRow = Prisma.SprintGetPayload<SelectQuery<typeof SPRINT_SELECT>>

export type SprintRefRow = Prisma.SprintGetPayload<
  SelectQuery<typeof SPRINT_REF_SELECT>
>

export interface SprintsProject {
  id: string
  sprintsEnabled: boolean
}

export interface SprintChanges {
  name: string | undefined
  goal: string | undefined
  startDate: Date | null | undefined
  endDate: Date | null | undefined
}

export interface NewSprint extends SprintChanges {
  projectId: string
  number: number
  name: string
}

export interface SprintCreatedPayload {
  projectId: string
  sprint: Sprint
}

export interface SprintUpdatedPayload extends SprintCreatedPayload {
  movedCount: number
}

export interface SprintDeletedPayload {
  projectId: string
  sprintId: string
  movedCount: number
}
