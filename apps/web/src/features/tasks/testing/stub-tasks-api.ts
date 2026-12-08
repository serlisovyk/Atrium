import {
  createTaskRequestSchema,
  updateTaskRequestSchema,
  type Member,
  type Project,
  type Status,
  type Task,
  type Workspace,
} from '@atrium/shared'
import { errorResponse } from '@shared/testing/error-response'
import { stubFetchHandler } from '@shared/testing/stub-fetch-handler'
import { OWNER_MEMBER } from '@features/members/testing'
import { PROJECT, SECOND_PROJECT, stubProjectsApi } from '@features/projects/testing'
import { WORKSPACE } from '@features/workspaces/testing'
import { STATUSES } from './task.fixture'

const TASKS_PATH_PATTERN =
  /^\/api\/v1\/workspaces\/[^/]+\/projects\/([^/]+)\/(tasks|statuses)(?:\/(\d+))?$/

const NEW_TASK_CATEGORIES: readonly string[] = ['backlog', 'unstarted']

interface StubTasksApiOptions {
  tasks?: readonly Task[]
  statuses?: readonly Status[]
  members?: readonly Member[]
}

export function stubTasksApi(
  workspace: Workspace = WORKSPACE,
  projects: readonly Project[] = [PROJECT, SECOND_PROJECT],
  options: StubTasksApiOptions = {},
) {
  const { tasks: initialTasks = [], statuses = STATUSES, members } = options

  const projectsApi = stubProjectsApi(workspace, projects, { members })

  let tasks = [...initialTasks]

  let areTasksFailing = false
  let areStatusesFailing = false
  let isCreateFailing = false
  let isMoveFailing = false

  const tasksOf = (key: string) =>
    tasks.filter((task) => task.key.startsWith(`${key}-`))

  const fetchMock = stubFetchHandler(async (request) => {
    const { pathname } = new URL(request.url)

    const match = TASKS_PATH_PATTERN.exec(pathname)

    if (!match) return projectsApi.fetchMock(request)

    const [, key = '', resource, number] = match

    const project = projects.find((candidate) => candidate.key === key)

    if (!project) return errorResponse(404, 'NOT_FOUND')

    if (resource === 'statuses') {
      if (areStatusesFailing) return errorResponse(500, 'INTERNAL')

      return Response.json({ statuses })
    }

    if (request.method === 'GET') {
      if (areTasksFailing) return errorResponse(500, 'INTERNAL')

      return Response.json({ tasks: tasksOf(key) })
    }

    if (project.archivedAt !== null) return errorResponse(409, 'PROJECT_ARCHIVED')

    if (request.method === 'POST') {
      if (isCreateFailing) return errorResponse(500, 'INTERNAL')

      const body = createTaskRequestSchema.parse(await request.clone().json())
      const nextNumber = Math.max(0, ...tasksOf(key).map((item) => item.number)) + 1
      const status = statuses.find(({ category }) =>
        NEW_TASK_CATEGORIES.includes(category),
      )

      const task: Task = {
        ...body,
        id: crypto.randomUUID(),
        number: nextNumber,
        key: `${key}-${nextNumber}`,
        statusId: status?.id ?? '',
        creatorId: OWNER_MEMBER.userId,
        subtaskProgress: { done: 0, total: 0 },
        closedAt: null,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      }

      tasks = [...tasks, task]

      return Response.json({ task }, { status: 201 })
    }

    if (isMoveFailing) return errorResponse(500, 'INTERNAL')

    const changes = updateTaskRequestSchema.parse(await request.clone().json())
    const current = tasksOf(key).find((task) => task.number === Number(number))

    if (!current) return errorResponse(404, 'NOT_FOUND')

    const changed: Task = { ...current, ...changes }

    tasks = tasks.map((task) => (task.id === changed.id ? changed : task))

    return Response.json({ task: changed })
  })

  const failTasks = (isFailing: boolean) => {
    areTasksFailing = isFailing
  }

  const failStatuses = (isFailing: boolean) => {
    areStatusesFailing = isFailing
  }

  const failCreate = (isFailing: boolean) => {
    isCreateFailing = isFailing
  }

  const failMove = (isFailing: boolean) => {
    isMoveFailing = isFailing
  }

  return { fetchMock, failTasks, failStatuses, failCreate, failMove }
}
