import {
  taskResponseSchema,
  type MyTask,
  type Project,
  type Status,
  type Task,
  type Workspace,
} from '@atrium/shared'
import { errorResponse } from '@shared/testing/error-response'
import { PROJECT, SECOND_PROJECT } from '@features/projects/testing'
import { STATUSES, stubTasksApi } from '@features/tasks/testing'
import { WORKSPACE } from '@features/workspaces/testing'

const MY_TASKS_PATH_PATTERN = /^\/api\/v1\/workspaces\/[^/]+\/my-tasks$/

const TASK_PATH_PATTERN =
  /^\/api\/v1\/workspaces\/[^/]+\/projects\/[^/]+\/tasks\/\d+$/

interface StubMyTasksApiOptions {
  myTasks?: readonly MyTask[]
  tasks?: readonly Task[]
  statuses?: readonly Status[]
  projectStatuses?: Readonly<Record<string, readonly Status[]>>
}

export function stubMyTasksApi(
  workspace: Workspace = WORKSPACE,
  projects: readonly Project[] = [PROJECT, SECOND_PROJECT],
  options: StubMyTasksApiOptions = {},
) {
  const {
    myTasks: initialMyTasks = [],
    tasks = [],
    statuses = STATUSES,
    projectStatuses,
  } = options

  const tasksApi = stubTasksApi(workspace, projects, {
    tasks,
    statuses,
    projectStatuses,
  })
  const { fetchMock, failUpdate, holdUpdate } = tasksApi

  const answerOthers = fetchMock.getMockImplementation()

  let myTasks = [...initialMyTasks]

  let isFailing = false

  const followUpdate = async (response: Response) => {
    if (!response.ok) return

    const { task } = taskResponseSchema.parse(await response.clone().json())

    myTasks = myTasks.map((myTask) => {
      if (myTask.task.id !== task.id) return myTask

      const status = statuses.find(({ id }) => id === task.statusId)

      return { ...myTask, task, status: status ?? myTask.status }
    })
  }

  fetchMock.mockImplementation(async (request) => {
    const { pathname } = new URL(request.url)

    if (!MY_TASKS_PATH_PATTERN.test(pathname)) {
      const response =
        (await answerOthers?.(request)) ?? errorResponse(500, 'INTERNAL')

      if (request.method === 'PATCH' && TASK_PATH_PATTERN.test(pathname)) {
        await followUpdate(response)
      }

      return response
    }

    if (isFailing) return errorResponse(500, 'INTERNAL')

    return Response.json({ tasks: myTasks })
  })

  const setMyTasks = (next: readonly MyTask[]) => {
    myTasks = [...next]
  }

  const failMyTasks = (isFailed: boolean) => {
    isFailing = isFailed
  }

  return { fetchMock, setMyTasks, failMyTasks, failUpdate, holdUpdate }
}
