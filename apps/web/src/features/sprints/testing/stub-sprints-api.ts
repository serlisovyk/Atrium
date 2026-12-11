import {
  createSprintRequestSchema,
  updateSprintRequestSchema,
  type Project,
  type Sprint,
  type Task,
  type Workspace,
} from '@atrium/shared'
import { errorResponse } from '@shared/testing/error-response'
import { stubFetchHandler } from '@shared/testing/stub-fetch-handler'
import { PROJECT, SECOND_PROJECT } from '@features/projects/testing'
import { stubTasksApi } from '@features/tasks/testing'
import { WORKSPACE } from '@features/workspaces/testing'
import { SPRINTS } from './sprint.fixture'

const SPRINTS_PATH_PATTERN =
  /^\/api\/v1\/workspaces\/[^/]+\/projects\/([^/]+)\/sprints(?:\/([^/]+))?$/

interface StubSprintsApiOptions {
  sprints?: readonly Sprint[]
  tasks?: readonly Task[]
}

export function stubSprintsApi(
  workspace: Workspace = WORKSPACE,
  projects: readonly Project[] = [PROJECT, SECOND_PROJECT],
  options: StubSprintsApiOptions = {},
) {
  const { sprints: initialSprints = SPRINTS, tasks } = options

  const tasksApi = stubTasksApi(workspace, projects, { tasks })

  let sprints = [...initialSprints]

  let areSprintsFailing = false
  let sprintCounter = Math.max(0, ...sprints.map(({ number }) => number))

  const fetchMock = stubFetchHandler(async (request) => {
    const { pathname } = new URL(request.url)

    const match = SPRINTS_PATH_PATTERN.exec(pathname)

    if (!match) return tasksApi.fetchMock(request)

    const [, key = '', sprintId] = match

    const project = projects.find((candidate) => candidate.key === key)

    if (!project) return errorResponse(404, 'NOT_FOUND')

    if (request.method === 'GET') {
      if (areSprintsFailing) return errorResponse(500, 'INTERNAL')

      return Response.json({ sprints })
    }

    if (workspace.role === 'guest') return errorResponse(403, 'FORBIDDEN')

    if (project.archivedAt !== null) return errorResponse(409, 'PROJECT_ARCHIVED')

    if (!project.sprintsEnabled) return errorResponse(409, 'SPRINTS_DISABLED')

    if (request.method === 'POST') {
      const body = createSprintRequestSchema.parse(await request.clone().json())

      sprintCounter += 1

      const now = new Date().toISOString()

      const sprint: Sprint = {
        id: crypto.randomUUID(),
        number: sprintCounter,
        name: body.name ?? `Sprint ${sprintCounter}`,
        goal: body.goal,
        startDate: body.startDate,
        endDate: body.endDate,
        state: 'planned',
        startPoints: null,
        completedPoints: null,
        createdAt: now,
        updatedAt: now,
      }

      sprints = [...sprints, sprint]

      return Response.json({ sprint }, { status: 201 })
    }

    const current = sprints.find(({ id }) => id === sprintId)

    if (!current) return errorResponse(404, 'NOT_FOUND')

    if (current.state !== 'planned') return errorResponse(409, 'SPRINT_STATE')

    if (request.method === 'DELETE') {
      sprints = sprints.filter(({ id }) => id !== current.id)
      tasksApi.releaseSprint(current.id)

      return new Response(null, { status: 204 })
    }

    const changes = updateSprintRequestSchema.parse(await request.clone().json())

    const changed: Sprint = { ...current, ...changes }

    sprints = sprints.map((sprint) => (sprint.id === current.id ? changed : sprint))

    return Response.json({ sprint: changed })
  })

  const failSprints = (isFailing: boolean) => {
    areSprintsFailing = isFailing
  }

  const addSprint = (sprint: Sprint) => {
    sprints = [...sprints, sprint]
  }

  return {
    fetchMock,
    addSprint,
    failSprints,
    replaceTask: tasksApi.replaceTask,
    failUpdate: tasksApi.failUpdate,
    failTasks: tasksApi.failTasks,
  }
}
