import {
  createTimeEntryRequestSchema,
  updateTimeEntryRequestSchema,
  WORKSPACE_ROLE,
  type Project,
  type Task,
  type TimeEntry,
  type Workspace,
} from '@atrium/shared'
import { AUTH_RESPONSE } from '@features/auth/testing'
import { errorResponse } from '@shared/testing/error-response'

const TIME_ENTRIES_PATH_PATTERN =
  /^\/api\/v1\/workspaces\/[^/]+\/projects\/([^/]+)\/tasks\/(\d+)\/time-entries(?:\/([^/]+))?$/

const newestFirst = (first: TimeEntry, second: TimeEntry) => {
  return (
    second.date.localeCompare(first.date) ||
    second.createdAt.localeCompare(first.createdAt)
  )
}

export function stubTimeEntries(
  workspace: Workspace,
  projects: readonly Project[],
  initialEntries: readonly TimeEntry[],
  findTask: (key: string, number: number) => Task | undefined,
) {
  let entries = [...initialEntries]

  let areEntriesFailing = false
  let areWritesFailing = false

  const canLog = (task: Task) => {
    if (workspace.role !== WORKSPACE_ROLE.GUEST) return true

    return task.assigneeId === AUTH_RESPONSE.user.id
  }

  const write = async (
    request: Request,
    project: Project,
    task: Task,
    entryId: string | undefined,
  ) => {
    if (project.archivedAt !== null) return errorResponse(409, 'PROJECT_ARCHIVED')

    if (!canLog(task)) return errorResponse(403, 'FORBIDDEN')

    if (areWritesFailing) return errorResponse(500, 'INTERNAL')

    if (request.method === 'POST') {
      const body = createTimeEntryRequestSchema.parse(await request.clone().json())

      const now = new Date().toISOString()

      const entry: TimeEntry = {
        ...body,
        id: crypto.randomUUID(),
        taskId: task.id,
        author: {
          id: AUTH_RESPONSE.user.id,
          name: AUTH_RESPONSE.user.name,
          avatarUrl: null,
        },
        createdAt: now,
        updatedAt: now,
      }

      entries = [...entries, entry]

      return Response.json({ entry }, { status: 201 })
    }

    const current = entries.find(
      (entry) => entry.id === entryId && entry.taskId === task.id,
    )

    if (!current) return errorResponse(404, 'NOT_FOUND')

    if (current.author?.id !== AUTH_RESPONSE.user.id) {
      return errorResponse(403, 'FORBIDDEN')
    }

    if (request.method === 'PATCH') {
      const body = updateTimeEntryRequestSchema.parse(await request.clone().json())

      const updated: TimeEntry = {
        ...current,
        ...body,
        updatedAt: new Date().toISOString(),
      }

      entries = entries.map((entry) => (entry.id === current.id ? updated : entry))

      return Response.json({ entry: updated })
    }

    entries = entries.filter((entry) => entry.id !== current.id)

    return new Response(null, { status: 204 })
  }

  const handle = async (request: Request) => {
    const match = TIME_ENTRIES_PATH_PATTERN.exec(new URL(request.url).pathname)

    if (!match) return

    const [, key = '', number = '', entryId] = match

    const project = projects.find((candidate) => candidate.key === key)

    const task = findTask(key, Number(number))

    if (!project || !task) return errorResponse(404, 'NOT_FOUND')

    if (request.method !== 'GET') return write(request, project, task, entryId)

    if (areEntriesFailing) return errorResponse(500, 'INTERNAL')

    const own = entries.filter((entry) => entry.taskId === task.id)

    const { searchParams } = new URL(request.url)

    const page = Number(searchParams.get('page') ?? 1)

    const pageSize = Number(searchParams.get('pageSize') ?? 50)

    return Response.json({
      entries: own.sort(newestFirst).slice((page - 1) * pageSize, page * pageSize),
      total: own.length,
      page,
      pageSize,
    })
  }

  const sumOf = (taskIds: readonly string[]) => {
    return entries
      .filter((entry) => taskIds.includes(entry.taskId))
      .reduce((sum, { minutes }) => sum + minutes, 0)
  }

  const addEntry = (taskId: string, date: string, minutes: number) => {
    const now = new Date().toISOString()

    const entry: TimeEntry = {
      id: crypto.randomUUID(),
      taskId,
      author: {
        id: AUTH_RESPONSE.user.id,
        name: AUTH_RESPONSE.user.name,
        avatarUrl: null,
      },
      date,
      minutes,
      note: '',
      createdAt: now,
      updatedAt: now,
    }

    entries = [...entries, entry]

    return entry
  }

  const setEntries = (replacement: readonly TimeEntry[]) => {
    entries = [...replacement]
  }

  const failEntries = (isFailing: boolean) => {
    areEntriesFailing = isFailing
  }

  const failWrites = (isFailing: boolean) => {
    areWritesFailing = isFailing
  }

  return { handle, sumOf, addEntry, setEntries, failEntries, failWrites }
}
