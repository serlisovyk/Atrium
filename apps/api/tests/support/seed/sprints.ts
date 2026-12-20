import { randomUUID } from 'node:crypto'
import { TEAM_SLUG, PROJECT_KEY } from '@tests/support/constants'
import {
  db,
  type StoredProject,
  type StoredSprint,
} from '@tests/support/fake-prisma'
import { addProject } from './projects'
import { seedTeam } from './workspaces'

export function addSprint(
  project: Pick<StoredProject, 'id' | 'sprintCounter'>,
  changes: Partial<StoredSprint> = {},
) {
  const number = project.sprintCounter + 1

  const sprint: StoredSprint = {
    id: randomUUID(),
    projectId: project.id,
    number,
    name: `Sprint ${number}`,
    goal: '',
    startDate: null,
    endDate: null,
    state: 'planned',
    startPoints: null,
    completedPoints: null,
    createdAt: new Date(),
    updatedAt: new Date(),
    ...changes,
  }

  project.sprintCounter = Math.max(project.sprintCounter, sprint.number)
  db.sprints.push(sprint)

  return sprint
}

export function seedSprintProject(isEnabled = true) {
  const { teamId, users } = seedTeam(TEAM_SLUG)

  const project = addProject(teamId, PROJECT_KEY, { sprintsEnabled: isEnabled })

  return { teamId, users, project }
}
