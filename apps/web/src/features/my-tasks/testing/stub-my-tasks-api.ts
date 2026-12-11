import type { MyTask, Project, Task, Workspace } from '@atrium/shared'
import { errorResponse } from '@shared/testing/error-response'
import { PROJECT, SECOND_PROJECT } from '@features/projects/testing'
import { stubTasksApi } from '@features/tasks/testing'
import { WORKSPACE } from '@features/workspaces/testing'

const MY_TASKS_PATH_PATTERN = /^\/api\/v1\/workspaces\/[^/]+\/my-tasks$/

interface StubMyTasksApiOptions {
  myTasks?: readonly MyTask[]
  tasks?: readonly Task[]
}

export function stubMyTasksApi(
  workspace: Workspace = WORKSPACE,
  projects: readonly Project[] = [PROJECT, SECOND_PROJECT],
  options: StubMyTasksApiOptions = {},
) {
  const { myTasks: initialMyTasks = [], tasks = [] } = options

  const tasksApi = stubTasksApi(workspace, projects, { tasks })
  const { fetchMock } = tasksApi

  const answerOthers = fetchMock.getMockImplementation()

  let myTasks = [...initialMyTasks]

  let isFailing = false

  fetchMock.mockImplementation((request) => {
    const { pathname } = new URL(request.url)

    if (!MY_TASKS_PATH_PATTERN.test(pathname)) {
      return (
        answerOthers?.(request) ?? Promise.resolve(errorResponse(500, 'INTERNAL'))
      )
    }

    if (isFailing) return Promise.resolve(errorResponse(500, 'INTERNAL'))

    return Promise.resolve(Response.json({ tasks: myTasks }))
  })

  const setMyTasks = (next: readonly MyTask[]) => {
    myTasks = [...next]
  }

  const failMyTasks = (isFailed: boolean) => {
    isFailing = isFailed
  }

  return { fetchMock, setMyTasks, failMyTasks }
}
