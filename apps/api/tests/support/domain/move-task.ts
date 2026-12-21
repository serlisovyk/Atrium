import { WORKSPACE_ROLE } from '@atrium/shared'
import { PROJECT_KEY } from '@tests/support/constants'
import { db } from '@tests/support/fake-prisma'
import type { ApiClient } from '@tests/support/http/api-client'
import { API_ROUTES } from '@tests/support/http/api-routes'
import { addTask, seedTaskProject } from '@tests/support/seed/tasks'

const { OWNER } = WORKSPACE_ROLE

export function moveTask(
  api: ApiClient,
  userId: string,
  number: number,
  body: object,
  key = PROJECT_KEY,
) {
  return api
    .as(userId)
    .post(`${API_ROUTES.workspace().project(key).tasks()}/${number}/move`, body)
}

export function columnOf(statusId: string) {
  return db.tasks
    .filter((task) => task.statusId === statusId)
    .toSorted((first, second) =>
      first.rank === second.rank
        ? first.id.localeCompare(second.id)
        : Number(first.rank > second.rank) - Number(first.rank < second.rank),
    )
    .map(({ number }) => number)
}

export function seedColumns() {
  const taskProject = seedTaskProject()

  const [backlog, unstarted, started, done] = taskProject.statuses

  const creatorId = taskProject.users[OWNER].id

  const web1 = addTask(taskProject.project, started?.id ?? '', creatorId)
  const web2 = addTask(taskProject.project, unstarted?.id ?? '', creatorId)
  const web3 = addTask(taskProject.project, unstarted?.id ?? '', creatorId)
  const web4 = addTask(taskProject.project, unstarted?.id ?? '', creatorId)
  const web5 = addTask(taskProject.project, started?.id ?? '', creatorId)

  return {
    ...taskProject,
    backlog: backlog?.id ?? '',
    unstarted: unstarted?.id ?? '',
    started: started?.id ?? '',
    done: done?.id ?? '',
    web1,
    web2,
    web3,
    web4,
    web5,
  }
}
