import {
  completeSprintRequestSchema,
  createSprintRequestSchema,
  updateSprintRequestSchema,
  type Project,
  type Sprint,
  type Burndown,
  type Task,
  type VelocitySprint,
  type Workspace,
} from '@atrium/shared'
import { errorResponse } from '@shared/testing/error-response'
import { stubFetchHandler } from '@shared/testing/stub-fetch-handler'
import { PROJECT, SECOND_PROJECT } from '@features/projects/testing'
import { stubTasksApi } from '@features/tasks/testing'
import { WORKSPACE } from '@features/workspaces/testing'
import { BURNDOWN, SPRINTS, VELOCITY_SPRINTS } from './sprint.fixture'

const SPRINTS_PATH_PATTERN =
  /^\/api\/v1\/workspaces\/[^/]+\/projects\/([^/]+)\/sprints(?:\/([^/]+)(?:\/(start|complete|burndown))?)?$/

interface StubSprintsApiOptions {
  sprints?: readonly Sprint[]
  tasks?: readonly Task[]
  velocity?: readonly VelocitySprint[]
  burndown?: Burndown
}

export function stubSprintsApi(
  workspace: Workspace = WORKSPACE,
  projects: readonly Project[] = [PROJECT, SECOND_PROJECT],
  options: StubSprintsApiOptions = {},
) {
  const {
    sprints: initialSprints = SPRINTS,
    tasks,
    velocity = VELOCITY_SPRINTS,
    burndown = BURNDOWN,
  } = options

  let sprints = [...initialSprints]

  const tasksApi = stubTasksApi(workspace, projects, {
    tasks,
    getActiveSprintId: () => {
      return sprints.find(({ state }) => state === 'active')?.id ?? null
    },
  })

  let areSprintsFailing = false
  let areChartsFailing = false
  let sprintCounter = Math.max(0, ...sprints.map(({ number }) => number))

  const replaceSprint = (changed: Sprint) => {
    sprints = sprints.map((sprint) => (sprint.id === changed.id ? changed : sprint))

    return Response.json({ sprint: changed })
  }

  const startSprint = (current: Sprint) => {
    if (current.state !== 'planned') return errorResponse(409, 'SPRINT_STATE')

    if (sprints.some(({ state }) => state === 'active')) {
      return errorResponse(409, 'SPRINT_ALREADY_ACTIVE')
    }

    const startPoints = tasksApi
      .tasksOfSprint(current.id)
      .reduce((sum, { points }) => sum + (points ?? 0), 0)

    const today = new Date().toISOString().slice(0, 10)

    return replaceSprint({
      ...current,
      state: 'active',
      startDate: current.startDate ?? today,
      startPoints,
    })
  }

  const completeSprint = (current: Sprint, moveTo: string | null) => {
    if (current.state !== 'active') return errorResponse(409, 'SPRINT_STATE')

    const target = sprints.find(({ id }) => id === moveTo)

    if (moveTo !== null && target?.state !== 'planned') {
      return errorResponse(400, 'BAD_REQUEST', { moveTo: 'INVALID' })
    }

    tasksApi.closeSprint(current.id, moveTo)

    return replaceSprint({ ...current, state: 'completed', completedPoints: 0 })
  }

  const fetchMock = stubFetchHandler(async (request) => {
    const { pathname } = new URL(request.url)

    const match = SPRINTS_PATH_PATTERN.exec(pathname)

    if (!match) return tasksApi.fetchMock(request)

    const [, key = '', sprintId, action] = match

    const project = projects.find((candidate) => candidate.key === key)

    if (!project) return errorResponse(404, 'NOT_FOUND')

    if (
      request.method === 'GET' &&
      (sprintId === 'velocity' || action === 'burndown')
    ) {
      if (areChartsFailing) return errorResponse(500, 'INTERNAL')

      if (sprintId === 'velocity') return Response.json({ sprints: velocity })

      return Response.json({ burndown: { ...burndown, sprintId } })
    }

    if (request.method === 'GET') {
      if (areSprintsFailing) return errorResponse(500, 'INTERNAL')

      return Response.json({ sprints })
    }

    if (workspace.role === 'guest') return errorResponse(403, 'FORBIDDEN')

    if (project.archivedAt !== null) return errorResponse(409, 'PROJECT_ARCHIVED')

    if (!project.sprintsEnabled) return errorResponse(409, 'SPRINTS_DISABLED')

    if (request.method === 'POST' && sprintId === undefined) {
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

    if (action === 'start') return startSprint(current)

    if (action === 'complete') {
      const body = completeSprintRequestSchema.parse(await request.clone().json())

      return completeSprint(current, body.moveTo)
    }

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

  const failCharts = (isFailing: boolean) => {
    areChartsFailing = isFailing
  }

  const finishSprint = (sprintId: string) => {
    sprints = sprints.map((sprint) => {
      return sprint.id === sprintId ? { ...sprint, state: 'completed' } : sprint
    })
  }

  const addSprint = (sprint: Sprint) => {
    sprints = [...sprints, sprint]
  }

  return {
    fetchMock,
    addSprint,
    finishSprint,
    failSprints,
    failCharts,
    replaceTask: tasksApi.replaceTask,
    failUpdate: tasksApi.failUpdate,
    holdMove: tasksApi.holdMove,
    failMove: tasksApi.failMove,
    failTasks: tasksApi.failTasks,
  }
}
