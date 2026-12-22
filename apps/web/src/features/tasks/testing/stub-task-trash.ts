import {
  ERROR_CODE,
  TRASH_RETENTION_DAYS,
  WORKSPACE_ROLE,
  type Project,
  type Task,
  type TrashedTask,
  type Workspace,
} from '@atrium/shared'
import { AUTH_RESPONSE } from '@features/auth/testing'
import { errorResponse } from '@shared/testing/error-response'
import { FOOTER_TASK } from './task.fixture'

const TRASH_PATH_PATTERN =
  /^\/api\/v1\/workspaces\/[^/]+\/projects\/([^/]+)\/trash(?:\/(\d+))?$/

const RESTORE_PATH_PATTERN =
  /^\/api\/v1\/workspaces\/[^/]+\/projects\/([^/]+)\/tasks\/(\d+)\/restore$/

interface TrashEntry {
  item: TrashedTask
  task: Task
  subtasks: Task[]
}

export function stubTaskTrash(
  workspace: Workspace,
  projects: readonly Project[],
  initialItems: readonly TrashedTask[],
  restoreTasks: (tasks: readonly Task[]) => void,
) {
  const toEntry = (item: TrashedTask): TrashEntry => ({
    item,
    task: {
      ...FOOTER_TASK,
      id: item.id,
      number: item.number,
      key: item.key,
      title: item.title,
      creatorId: item.creatorId,
      parentKey: item.parentKey,
    },
    subtasks: [],
  })

  let entries = initialItems.map(toEntry)

  let isReadFailing = false
  let areWritesFailing = false

  const isManager =
    workspace.role === WORKSPACE_ROLE.OWNER ||
    workspace.role === WORKSPACE_ROLE.ADMIN

  const canRestore = ({ task }: TrashEntry) => {
    if (isManager) return true

    return (
      workspace.role === WORKSPACE_ROLE.MEMBER &&
      task.creatorId === AUTH_RESPONSE.user.id
    )
  }

  const add = (task: Task, subtasks: readonly Task[]) => {
    const deletedAt = new Date()

    const purgeAt = new Date(deletedAt)

    purgeAt.setDate(purgeAt.getDate() + TRASH_RETENTION_DAYS)

    const item: TrashedTask = {
      id: task.id,
      number: task.number,
      key: task.key,
      title: task.title,
      deletedAt: deletedAt.toISOString(),
      purgeAt: purgeAt.toISOString(),
      deletedBy: {
        id: AUTH_RESPONSE.user.id,
        name: AUTH_RESPONSE.user.name,
        avatarUrl: null,
      },
      subtaskCount: subtasks.length,
      parentKey: task.parentKey,
      creatorId: task.creatorId,
    }

    entries = [{ item, task, subtasks: [...subtasks] }, ...entries]
  }

  const restore = (project: Project, number: number) => {
    const entry = entries.find(({ item }) => item.number === number)

    if (!entry) return errorResponse(404, 'NOT_FOUND')

    if (!canRestore(entry)) return errorResponse(403, 'FORBIDDEN')

    if (project.archivedAt !== null) return errorResponse(409, 'PROJECT_ARCHIVED')

    const { parentKey } = entry.item

    if (parentKey && entries.some(({ item }) => item.key === parentKey)) {
      return errorResponse(409, ERROR_CODE.PARENT_IN_TRASH)
    }

    entries = entries.filter((candidate) => candidate !== entry)
    restoreTasks([entry.task, ...entry.subtasks])

    return Response.json({
      task: { ...entry.task, isSaved: false, isWatching: false, watcherCount: 0 },
    })
  }

  const handle = (request: Request) => {
    const { pathname } = new URL(request.url)

    const restoreMatch = RESTORE_PATH_PATTERN.exec(pathname)

    const trashMatch = TRASH_PATH_PATTERN.exec(pathname)

    const key = restoreMatch?.[1] ?? trashMatch?.[1]

    if (key === undefined) return

    const project = projects.find((candidate) => candidate.key === key)

    if (!project) return errorResponse(404, 'NOT_FOUND')

    if (restoreMatch) {
      if (areWritesFailing) return errorResponse(500, 'INTERNAL')

      return restore(project, Number(restoreMatch[2]))
    }

    if (request.method === 'GET') {
      if (isReadFailing) return errorResponse(500, 'INTERNAL')

      const { searchParams } = new URL(request.url)

      const page = Number(searchParams.get('page') ?? 1)

      const pageSize = Number(searchParams.get('pageSize') ?? 50)

      return Response.json({
        tasks: entries
          .map(({ item }) => item)
          .slice((page - 1) * pageSize, page * pageSize),
        total: entries.length,
        page,
        pageSize,
      })
    }

    if (areWritesFailing) return errorResponse(500, 'INTERNAL')

    if (!isManager) return errorResponse(403, 'FORBIDDEN')

    const number = trashMatch?.[2]

    if (number === undefined) {
      entries = []

      return new Response(null, { status: 204 })
    }

    if (!entries.some(({ item }) => item.number === Number(number))) {
      return errorResponse(404, 'NOT_FOUND')
    }

    entries = entries.filter(({ item }) => item.number !== Number(number))

    return new Response(null, { status: 204 })
  }

  const setTrash = (items: readonly TrashedTask[]) => {
    entries = items.map(toEntry)
  }

  const failTrash = (isFailing: boolean) => {
    isReadFailing = isFailing
  }

  const failTrashWrites = (isFailing: boolean) => {
    areWritesFailing = isFailing
  }

  return { handle, add, setTrash, failTrash, failTrashWrites }
}
