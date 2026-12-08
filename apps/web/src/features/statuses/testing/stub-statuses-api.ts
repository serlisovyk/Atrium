import {
  createStatusRequestSchema,
  OPEN_STATUS_CATEGORIES,
  statusPositionRequestSchema,
  STATUS_CATEGORY,
  updateStatusRequestSchema,
  type Member,
  type Project,
  type Status,
  type Task,
  type Workspace,
} from '@atrium/shared'
import { errorResponse } from '@shared/testing/error-response'
import { stubFetchHandler } from '@shared/testing/stub-fetch-handler'
import { PROJECT, SECOND_PROJECT } from '@features/projects/testing'
import { STATUSES, stubTasksApi } from '@features/tasks/testing'
import { WORKSPACE } from '@features/workspaces/testing'

const STATUSES_PATH_PATTERN =
  /^\/api\/v1\/workspaces\/[^/]+\/projects\/([^/]+)\/statuses(?:\/([^/]+?)(\/position)?)?$/

interface StubStatusesApiOptions {
  statuses?: readonly Status[]
  tasks?: readonly Task[]
  members?: readonly Member[]
}

function isRequiredSetKept(statuses: readonly Status[]) {
  const hasOpen = statuses.some(({ category }) =>
    OPEN_STATUS_CATEGORIES.some((open) => open === category),
  )
  const hasDone = statuses.some(({ category }) => category === STATUS_CATEGORY.DONE)

  return hasOpen && hasDone
}

export function stubStatusesApi(
  workspace: Workspace = WORKSPACE,
  projects: readonly Project[] = [PROJECT, SECOND_PROJECT],
  options: StubStatusesApiOptions = {},
) {
  const { statuses: initialStatuses = STATUSES, tasks, members } = options

  const tasksApi = stubTasksApi(workspace, projects, {
    tasks,
    statuses: initialStatuses,
    members,
  })

  let statuses = [...initialStatuses]

  let areStatusesFailing = false

  const fetchMock = stubFetchHandler(async (request) => {
    const { pathname } = new URL(request.url)

    const match = STATUSES_PATH_PATTERN.exec(pathname)

    if (!match) return tasksApi.fetchMock(request)

    const [, key = '', statusId, position] = match

    const project = projects.find((candidate) => candidate.key === key)

    if (!project) return errorResponse(404, 'NOT_FOUND')

    if (request.method === 'GET') {
      if (areStatusesFailing) return errorResponse(500, 'INTERNAL')

      return Response.json({ statuses })
    }

    if (project.archivedAt !== null) return errorResponse(409, 'PROJECT_ARCHIVED')

    if (request.method === 'POST') {
      const body = createStatusRequestSchema.parse(await request.clone().json())

      const status: Status = { ...body, id: crypto.randomUUID() }

      statuses = [...statuses, status]

      return Response.json({ status }, { status: 201 })
    }

    const current = statuses.find(({ id }) => id === statusId)

    if (!current) return errorResponse(404, 'NOT_FOUND')

    if (request.method === 'DELETE') {
      const rest = statuses.filter(({ id }) => id !== current.id)

      if (!isRequiredSetKept(rest)) return errorResponse(409, 'STATUS_REQUIRED')

      statuses = rest

      return new Response(null, { status: 204 })
    }

    if (position) {
      const { afterId } = statusPositionRequestSchema.parse(
        await request.clone().json(),
      )

      const rest = statuses.filter(({ id }) => id !== current.id)
      const index =
        afterId === null ? 0 : rest.findIndex(({ id }) => id === afterId) + 1

      statuses = [...rest.slice(0, index), current, ...rest.slice(index)]

      return Response.json({ status: current })
    }

    const changes = updateStatusRequestSchema.parse(await request.clone().json())
    const changed: Status = { ...current, ...changes }
    const changedSet = statuses.map((status) =>
      status.id === current.id ? changed : status,
    )

    if (!isRequiredSetKept(changedSet)) return errorResponse(409, 'STATUS_REQUIRED')

    statuses = changedSet

    return Response.json({ status: changed })
  })

  const failStatuses = (isFailing: boolean) => {
    areStatusesFailing = isFailing
  }

  return { fetchMock, failStatuses, failTasks: tasksApi.failTasks }
}
