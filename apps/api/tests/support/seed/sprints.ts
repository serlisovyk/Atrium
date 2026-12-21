import { randomUUID } from 'node:crypto'
import type { Project, Sprint } from '@common/prisma/generated/client'
import { PROJECT_KEY } from '@tests/support/constants'
import { db } from '@tests/support/fake-prisma'
import { addProject } from './projects'
import { seedTeam } from './workspaces'

export function addSprint(
  project: Pick<Project, 'id' | 'sprintCounter'>,
  changes: Partial<Sprint> = {},
) {
  const number = project.sprintCounter + 1

  const sprint: Sprint = {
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
  const { teamId, users } = seedTeam()

  const project = addProject(teamId, PROJECT_KEY, { sprintsEnabled: isEnabled })

  return { teamId, users, project }
}
