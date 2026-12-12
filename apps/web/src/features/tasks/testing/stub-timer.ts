import {
  startTimerRequestSchema,
  WORKSPACE_ROLE,
  type Project,
  type Task,
  type TimeEntry,
  type Timer,
  type Workspace,
} from '@atrium/shared'
import { AUTH_RESPONSE } from '@features/auth/testing'
import { errorResponse } from '@shared/testing/error-response'

const TIMER_PATH = '/api/v1/timer'

const STOP_PATH = '/api/v1/timer/stop'

const START_PATH_PATTERN =
  /^\/api\/v1\/workspaces\/[^/]+\/projects\/([^/]+)\/tasks\/(\d+)\/timer$/

const MILLISECONDS_PER_MINUTE = 60_000

export function stubTimer(
  workspace: Workspace,
  projects: readonly Project[],
  findTask: (key: string, number: number) => Task | undefined,
  addEntry: (taskId: string, date: string, minutes: number) => TimeEntry,
) {
  let timer: Timer | null = null

  let isFailing = false

  const stopCurrent = () => {
    if (!timer) return null

    const { task, date, startedAt } = timer

    const minutes = Math.floor(
      (Date.now() - Date.parse(startedAt)) / MILLISECONDS_PER_MINUTE,
    )

    timer = null

    if (minutes < 1) return null

    return addEntry(task.id, date, minutes)
  }

  const start = async (request: Request, project: Project, task: Task) => {
    if (project.archivedAt !== null) return errorResponse(409, 'PROJECT_ARCHIVED')

    const isForeignTask = task.assigneeId !== AUTH_RESPONSE.user.id

    if (workspace.role === WORKSPACE_ROLE.GUEST && isForeignTask) {
      return errorResponse(403, 'FORBIDDEN')
    }

    if (isFailing) return errorResponse(500, 'INTERNAL')

    const { date } = startTimerRequestSchema.parse(await request.clone().json())

    if (timer?.task.id === task.id) return Response.json({ timer, entry: null })

    const entry = stopCurrent()

    const started: Timer = {
      id: crypto.randomUUID(),
      startedAt: new Date().toISOString(),
      date,
      task: {
        id: task.id,
        number: task.number,
        title: task.title,
        projectId: project.id,
        projectKey: project.key,
        workspaceSlug: workspace.slug,
      },
    }

    timer = started

    return Response.json({ timer: started, entry })
  }

  const handle = async (request: Request) => {
    const { pathname } = new URL(request.url)

    if (pathname === TIMER_PATH) {
      if (isFailing) return errorResponse(500, 'INTERNAL')

      return Response.json({ timer })
    }

    if (pathname === STOP_PATH) {
      if (!timer) return errorResponse(404, 'NOT_FOUND')

      if (isFailing) return errorResponse(500, 'INTERNAL')

      return Response.json({ entry: stopCurrent() })
    }

    const match = START_PATH_PATTERN.exec(pathname)

    if (!match) return

    const [, key = '', number = ''] = match

    const project = projects.find((candidate) => candidate.key === key)

    const task = findTask(key, Number(number))

    if (!project || !task) return errorResponse(404, 'NOT_FOUND')

    return start(request, project, task)
  }

  const setTimer = (replacement: Timer | null) => {
    timer = replacement
  }

  const failTimer = (isFailingNow: boolean) => {
    isFailing = isFailingNow
  }

  return { handle, setTimer, failTimer }
}
