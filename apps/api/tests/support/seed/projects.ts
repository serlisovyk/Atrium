import { randomUUID } from 'node:crypto'
import { type StatusCategory } from '@atrium/shared'
import { withInitialRanks } from '@shared/utils'
import { ONE_SECOND_MS } from '@tests/support/constants'
import {
  db,
  type StoredLabel,
  type StoredProject,
  type StoredProjectGuest,
  type StoredStatus,
} from '@tests/support/fake-prisma'

export function addProject(
  workspaceId: string,
  key: string,
  changes: Partial<StoredProject> = {},
) {
  const latest = Math.max(0, ...db.projects.map(({ createdAt }) => +createdAt))

  const project: StoredProject = {
    id: randomUUID(),
    workspaceId,
    name: `Project ${key}`,
    key,
    description: '',
    archivedAt: null,
    sprintsEnabled: false,
    taskCounter: 0,
    sprintCounter: 0,
    createdAt: new Date(latest + ONE_SECOND_MS),
    updatedAt: new Date(latest + ONE_SECOND_MS),
    ...changes,
  }

  db.projects.push(project)

  return project
}

export function addStatus(
  projectId: string,
  rank: string,
  changes: Partial<StoredStatus> = {},
) {
  const status: StoredStatus = {
    id: randomUUID(),
    projectId,
    name: `Status ${rank}`,
    color: 'gray',
    category: 'started',
    rank,
    createdAt: new Date(),
    ...changes,
  }

  db.statuses.push(status)

  return status
}

export function addStatuses(projectId: string, categories: StatusCategory[]) {
  return withInitialRanks(
    categories.map((category, index) => ({ category, name: `Status ${index}` })),
  ).map(({ rank, ...changes }) => addStatus(projectId, rank, changes))
}

export function addLabel(
  projectId: string,
  name: string,
  changes: Partial<StoredLabel> = {},
) {
  const label: StoredLabel = {
    id: randomUUID(),
    projectId,
    name,
    nameKey: name.toLowerCase(),
    color: 'gray',
    createdAt: new Date(),
    ...changes,
  }

  db.labels.push(label)

  return label
}

export function listStatuses(projectId: string) {
  return db.statuses
    .filter((status) => status.projectId === projectId)
    .toSorted((first, second) => (first.rank < second.rank ? -1 : 1))
}

export function addProjectGuest(project: StoredProject, userId: string) {
  const { id: projectId, workspaceId } = project

  const membership = db.memberships.find(
    (row) => row.userId === userId && row.workspaceId === workspaceId,
  )

  if (!membership) throw new Error('The user is not a member of the workspace')

  const guest: StoredProjectGuest = {
    id: randomUUID(),
    projectId,
    membershipId: membership.id,
    createdAt: new Date(Date.now() + db.projectGuests.length * ONE_SECOND_MS),
  }

  db.projectGuests.push(guest)

  return guest
}
