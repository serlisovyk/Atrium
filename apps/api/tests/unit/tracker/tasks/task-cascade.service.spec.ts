import { Test } from '@nestjs/testing'
import { beforeAll, beforeEach, describe, expect, test } from 'vitest'
import { STATUS_CATEGORY, TASK_EVENT_TYPE } from '@atrium/shared'
import { TaskCascadeService } from '@modules/tracker/tasks/cascade'
import { TaskCascadeRepository } from '@modules/tracker/tasks/cascade/task-cascade.repository'
import { TaskHistoryService } from '@modules/tracker/tasks/history'
import { TaskHistoryRepository } from '@modules/tracker/tasks/history/task-history.repository'
import { PrismaService } from '@common/prisma'
import { PROJECT_KEY, TEAM_SLUG } from '@tests/support/constants'
import { db, fakePrisma, resetFakePrisma } from '@tests/support/fake-prisma'
import { addProject, addStatus } from '@tests/support/seed/projects'
import { addTask } from '@tests/support/seed/tasks'
import { addUser } from '@tests/support/seed/users'
import { addWorkspace } from '@tests/support/seed/workspaces'

let service: TaskCascadeService

beforeAll(async () => {
  const moduleRef = await Test.createTestingModule({
    providers: [
      TaskCascadeService,
      TaskCascadeRepository,
      TaskHistoryService,
      TaskHistoryRepository,
      { provide: PrismaService, useValue: fakePrisma },
    ],
  }).compile()

  service = moduleRef.get(TaskCascadeService)
})

beforeEach(() => resetFakePrisma())

function seedProject() {
  const workspace = addWorkspace(TEAM_SLUG)

  const project = addProject(workspace.id, PROJECT_KEY)

  const user = addUser('Owen')

  return { workspace, project, user }
}

function taskOf(taskId: string) {
  return db.tasks.find(({ id }) => id === taskId)
}

function eventsOf(taskId: string) {
  return db.taskEvents.filter((event) => event.taskId === taskId)
}

describe('TaskCascadeService', () => {
  describe('findIdsInStatus', () => {
    test('returns the ids of the tasks in the status', async () => {
      const { project, user } = seedProject()
      const todo = addStatus(project.id, 'a')
      const done = addStatus(project.id, 'b')
      const first = addTask(project, todo.id, user.id)
      const second = addTask(project, todo.id, user.id)
      addTask(project, done.id, user.id)

      const taskIds = await service.findIdsInStatus(todo.id)

      expect(taskIds.toSorted()).toEqual([first.id, second.id].toSorted())
    })
  })

  describe('moveToStatus', () => {
    test('moves the tasks, closes them and records the change', async () => {
      const { project, user } = seedProject()
      const todo = addStatus(project.id, 'a', {
        category: STATUS_CATEGORY.UNSTARTED,
      })
      const done = addStatus(project.id, 'b', { category: STATUS_CATEGORY.DONE })
      const task = addTask(project, todo.id, user.id)

      await service.moveToStatus(
        [task.id],
        { id: todo.id, category: STATUS_CATEGORY.UNSTARTED },
        { id: done.id, category: STATUS_CATEGORY.DONE },
        user.id,
      )

      expect(taskOf(task.id)?.statusId).toBe(done.id)
      expect(taskOf(task.id)?.closedAt).toBeInstanceOf(Date)
      expect(eventsOf(task.id)).toEqual([
        expect.objectContaining({
          actorId: user.id,
          type: TASK_EVENT_TYPE.STATUS_CHANGED,
          before: { statusId: todo.id, category: STATUS_CATEGORY.UNSTARTED },
          after: { statusId: done.id, category: STATUS_CATEGORY.DONE },
        }),
      ])
    })
  })

  describe('syncClosedAt', () => {
    test('closes the open tasks of a closed status', async () => {
      const { project, user } = seedProject()
      const done = addStatus(project.id, 'a', { category: STATUS_CATEGORY.DONE })
      const closedAt = new Date('2026-01-01')
      const open = addTask(project, done.id, user.id)
      const closedTask = addTask(project, done.id, user.id, { closedAt })

      await service.syncClosedAt(done.id, STATUS_CATEGORY.DONE)

      expect(taskOf(open.id)?.closedAt).toBeInstanceOf(Date)
      expect(taskOf(closedTask.id)?.closedAt).toEqual(closedAt)
    })

    test('reopens the tasks of an open status', async () => {
      const { project, user } = seedProject()
      const started = addStatus(project.id, 'a')
      const task = addTask(project, started.id, user.id, { closedAt: new Date() })

      await service.syncClosedAt(started.id, STATUS_CATEGORY.STARTED)

      expect(taskOf(task.id)?.closedAt).toBeNull()
    })
  })

  describe('clearAssigneeInProject', () => {
    test('unassigns the user in the project and returns it', async () => {
      const { workspace, project, user } = seedProject()
      const otherProject = addProject(workspace.id, 'APP')
      const status = addStatus(project.id, 'a')
      const otherStatus = addStatus(otherProject.id, 'a')
      const assignee = addUser('Gus')
      const task = addTask(project, status.id, user.id, { assigneeId: assignee.id })
      const kept = addTask(otherProject, otherStatus.id, user.id, {
        assigneeId: assignee.id,
      })

      const projectIds = await service.clearAssigneeInProject(
        assignee.id,
        project.id,
        user.id,
      )

      expect(projectIds).toEqual([project.id])
      expect(taskOf(task.id)?.assigneeId).toBeNull()
      expect(taskOf(kept.id)?.assigneeId).toBe(assignee.id)
      expect(eventsOf(task.id)).toEqual([
        expect.objectContaining({
          type: TASK_EVENT_TYPE.ASSIGNEE_CHANGED,
          before: { assigneeId: assignee.id },
          after: { assigneeId: null },
        }),
      ])
    })

    test('returns no projects when the user has no tasks', async () => {
      const { project, user } = seedProject()

      expect(
        await service.clearAssigneeInProject(user.id, project.id, user.id),
      ).toEqual([])
    })
  })

  describe('clearAssigneeInWorkspace', () => {
    test('unassigns the user in every project of the workspace and returns them', async () => {
      const { workspace, project, user } = seedProject()
      const otherProject = addProject(workspace.id, 'APP')
      const foreignWorkspace = addWorkspace('foreign')
      const foreignProject = addProject(foreignWorkspace.id, 'FOR')
      const assignee = addUser('Gus')
      const tasks = [project, otherProject, foreignProject].map((target) => {
        const status = addStatus(target.id, 'a')

        return addTask(target, status.id, user.id, { assigneeId: assignee.id })
      })

      const projectIds = await service.clearAssigneeInWorkspace(
        assignee.id,
        workspace.id,
        user.id,
      )

      expect(projectIds.toSorted()).toEqual([project.id, otherProject.id].toSorted())
      expect(tasks.map(({ id }) => taskOf(id)?.assigneeId)).toEqual([
        null,
        null,
        assignee.id,
      ])
    })

    test('returns no projects when the user has no tasks', async () => {
      const { workspace, user } = seedProject()

      expect(
        await service.clearAssigneeInWorkspace(user.id, workspace.id, user.id),
      ).toEqual([])
    })
  })
})
