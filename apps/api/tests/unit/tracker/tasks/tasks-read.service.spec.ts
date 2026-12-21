import { NotFoundException } from '@nestjs/common'
import { Test } from '@nestjs/testing'
import { beforeAll, beforeEach, describe, expect, test, vi } from 'vitest'
import { SavedService } from '@modules/activity/saved'
import { ProjectAccessService } from '@modules/tracker/projects/access'
import { TasksReadService } from '@modules/tracker/tasks'
import { TaskLinksService } from '@modules/tracker/tasks/links'
import { TasksRepository } from '@modules/tracker/tasks/tasks.repository'
import { TaskWatchersService } from '@modules/tracker/tasks/watchers'
import { TimeEntriesService } from '@modules/tracker/time-entries'
import { PrismaService } from '@common/prisma'
import { PROJECT_KEY, TEAM_SLUG } from '@tests/support/constants'
import { fakePrisma, resetFakePrisma } from '@tests/support/fake-prisma'
import { buildTask } from '@tests/support/fakes/build-task'
import { addProject, addStatus } from '@tests/support/seed/projects'
import { addTask } from '@tests/support/seed/tasks'
import { addUser } from '@tests/support/seed/users'
import { addWorkspace } from '@tests/support/seed/workspaces'

let service: TasksReadService

beforeAll(async () => {
  const moduleRef = await Test.createTestingModule({
    providers: [
      TasksReadService,
      TasksRepository,
      { provide: PrismaService, useValue: fakePrisma },
      { provide: ProjectAccessService, useValue: {} },
      { provide: TimeEntriesService, useValue: {} },
      { provide: TaskLinksService, useValue: {} },
      { provide: SavedService, useValue: {} },
      { provide: TaskWatchersService, useValue: {} },
    ],
  }).compile()

  service = moduleRef.get(TasksReadService)
})

beforeEach(() => resetFakePrisma())

describe('TasksReadService', () => {
  describe('findId', () => {
    test('returns the id of the task with the number in the project', async () => {
      const workspace = addWorkspace(TEAM_SLUG)
      const project = addProject(workspace.id, PROJECT_KEY)
      const otherProject = addProject(workspace.id, 'APP')
      const user = addUser('Owen')
      const task = addTask(project, addStatus(project.id, 'a').id, user.id)
      addTask(otherProject, addStatus(otherProject.id, 'a').id, user.id)

      expect(await service.findId(project.id, task.number)).toBe(task.id)
    })

    test('throws 404 for a number the project does not have', async () => {
      const workspace = addWorkspace(TEAM_SLUG)
      const project = addProject(workspace.id, PROJECT_KEY)

      await expect(service.findId(project.id, 7)).rejects.toThrow(NotFoundException)
    })
  })

  describe('findAccessRow', () => {
    test('returns who may touch the task with the number in the project', async () => {
      const workspace = addWorkspace(TEAM_SLUG)
      const project = addProject(workspace.id, PROJECT_KEY)
      const user = addUser('Owen')
      const task = addTask(project, addStatus(project.id, 'a').id, user.id)

      expect(await service.findAccessRow(project.id, task.number)).toEqual({
        id: task.id,
        creatorId: user.id,
        assigneeId: null,
        parentId: null,
      })
    })

    test('throws 404 for a number the project does not have', async () => {
      const workspace = addWorkspace(TEAM_SLUG)
      const project = addProject(workspace.id, PROJECT_KEY)

      await expect(service.findAccessRow(project.id, 7)).rejects.toThrow(
        NotFoundException,
      )
    })
  })

  describe('findPrior', () => {
    test('returns the task with the category of its status', async () => {
      const workspace = addWorkspace(TEAM_SLUG)
      const project = addProject(workspace.id, PROJECT_KEY)
      const user = addUser('Owen')
      const task = addTask(project, addStatus(project.id, 'a').id, user.id)

      const prior = await service.findPrior(project.id, task.id)

      expect(prior.id).toBe(task.id)
      expect(prior.status.category).toBeDefined()
    })

    test('throws 404 for a task of another project', async () => {
      const workspace = addWorkspace(TEAM_SLUG)
      const project = addProject(workspace.id, PROJECT_KEY)
      const otherProject = addProject(workspace.id, 'APP')
      const user = addUser('Owen')
      const task = addTask(project, addStatus(project.id, 'a').id, user.id)

      await expect(service.findPrior(otherProject.id, task.id)).rejects.toThrow(
        NotFoundException,
      )
    })
  })
  describe('presentInProject', () => {
    test('presents a task of the project under its key', async () => {
      const workspace = addWorkspace(TEAM_SLUG)
      const project = addProject(workspace.id, PROJECT_KEY)
      const user = addUser('Owen')
      const task = addTask(project, addStatus(project.id, 'a').id, user.id)
      const shown = buildTask({ id: task.id })

      const presentTask = vi.spyOn(service, 'presentTask').mockResolvedValue(shown)

      const presented = await service.presentInProject(
        PROJECT_KEY,
        project.id,
        task.id,
      )

      expect(presented).toBe(shown)
      expect(presentTask).toHaveBeenCalledWith(
        PROJECT_KEY,
        expect.objectContaining({ id: task.id }),
      )
    })

    test('answers null for a task of another project', async () => {
      const workspace = addWorkspace(TEAM_SLUG)
      const project = addProject(workspace.id, PROJECT_KEY)
      const user = addUser('Owen')
      const task = addTask(project, addStatus(project.id, 'a').id, user.id)

      expect(
        await service.presentInProject(PROJECT_KEY, 'other-project', task.id),
      ).toBeNull()
    })

    test('answers null for a task that does not exist', async () => {
      expect(
        await service.presentInProject(PROJECT_KEY, 'any', crypto.randomUUID()),
      ).toBeNull()
    })
  })
})
