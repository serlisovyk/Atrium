import { NotFoundException } from '@nestjs/common'
import { Test } from '@nestjs/testing'
import { beforeAll, beforeEach, describe, expect, test, vi } from 'vitest'
import type { Task } from '@atrium/shared'
import { SavedService } from '@modules/activity/saved'
import { ProjectAccessService } from '@modules/tracker/projects/access'
import { TasksReadService } from '@modules/tracker/tasks'
import { TaskLinksService } from '@modules/tracker/tasks/links'
import { TasksRepository } from '@modules/tracker/tasks/tasks.repository'
import { TaskWatchersService } from '@modules/tracker/tasks/watchers'
import { TimeEntriesService } from '@modules/tracker/time-entries'
import { PrismaService } from '@common/prisma'
import { fakePrisma, resetFakePrisma } from '../../../support/fake-prisma'
import {
  addProject,
  addSprint,
  addStatus,
  addTask,
  addUser,
  addWorkspace,
} from '../../../support/seed'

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
      const workspace = addWorkspace('team')
      const project = addProject(workspace.id, 'WEB')
      const otherProject = addProject(workspace.id, 'APP')
      const user = addUser('Owen')
      const task = addTask(project, addStatus(project.id, 'a').id, user.id)
      addTask(otherProject, addStatus(otherProject.id, 'a').id, user.id)

      expect(await service.findId(project.id, task.number)).toBe(task.id)
    })

    test('throws 404 for a number the project does not have', async () => {
      const workspace = addWorkspace('team')
      const project = addProject(workspace.id, 'WEB')

      await expect(service.findId(project.id, 7)).rejects.toThrow(NotFoundException)
    })
  })

  describe('findAccessRow', () => {
    test('returns who may touch the task with the number in the project', async () => {
      const workspace = addWorkspace('team')
      const project = addProject(workspace.id, 'WEB')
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
      const workspace = addWorkspace('team')
      const project = addProject(workspace.id, 'WEB')

      await expect(service.findAccessRow(project.id, 7)).rejects.toThrow(
        NotFoundException,
      )
    })
  })

  describe('findPrior', () => {
    test('returns the task with the category of its status', async () => {
      const workspace = addWorkspace('team')
      const project = addProject(workspace.id, 'WEB')
      const user = addUser('Owen')
      const task = addTask(project, addStatus(project.id, 'a').id, user.id)

      const prior = await service.findPrior(project.id, task.id)

      expect(prior.id).toBe(task.id)
      expect(prior.status.category).toBeDefined()
    })

    test('throws 404 for a task of another project', async () => {
      const workspace = addWorkspace('team')
      const project = addProject(workspace.id, 'WEB')
      const otherProject = addProject(workspace.id, 'APP')
      const user = addUser('Owen')
      const task = addTask(project, addStatus(project.id, 'a').id, user.id)

      await expect(service.findPrior(otherProject.id, task.id)).rejects.toThrow(
        NotFoundException,
      )
    })
  })
  describe('findSubtaskLinks', () => {
    test('returns the id and the parent of the subtasks of the parents asked', async () => {
      const workspace = addWorkspace('team')
      const project = addProject(workspace.id, 'WEB')
      const user = addUser('Owen')
      const status = addStatus(project.id, 'a').id
      const parent = addTask(project, status, user.id)
      const other = addTask(project, status, user.id)
      const subtask = addTask(project, status, user.id, { parentId: parent.id })

      addTask(project, status, user.id, { parentId: other.id })

      expect(await service.findSubtaskLinks([parent.id])).toEqual([
        { id: subtask.id, parentId: parent.id },
      ])
    })
  })

  describe('findSprintReportTasks', () => {
    test('returns the top-level tasks in the sprint now or listed, with what the report shows', async () => {
      const workspace = addWorkspace('team')
      const project = addProject(workspace.id, 'WEB')
      const user = addUser('Owen')
      const status = addStatus(project.id, 'a').id
      const sprint = addSprint(project)
      const inSprint = addTask(project, status, user.id, {
        sprintId: sprint.id,
        estimateMinutes: 60,
      })
      const left = addTask(project, status, user.id)

      addTask(project, status, user.id)
      addTask(project, status, user.id, {
        sprintId: sprint.id,
        parentId: inSprint.id,
      })

      const rows = await service.findSprintReportTasks(project.id, sprint.id, [
        left.id,
      ])

      expect(rows.toSorted((first, second) => first.number - second.number)).toEqual(
        [
          {
            id: inSprint.id,
            number: inSprint.number,
            title: inSprint.title,
            estimateMinutes: 60,
            parentId: null,
            sprintId: sprint.id,
          },
          {
            id: left.id,
            number: left.number,
            title: left.title,
            estimateMinutes: null,
            parentId: null,
            sprintId: null,
          },
        ],
      )
    })
  })

  describe('findReportTasks', () => {
    test('returns the tasks asked and the parents of the subtasks among them', async () => {
      const workspace = addWorkspace('team')
      const project = addProject(workspace.id, 'WEB')
      const user = addUser('Owen')
      const status = addStatus(project.id, 'a').id
      const parent = addTask(project, status, user.id)
      const subtask = addTask(project, status, user.id, { parentId: parent.id })
      const single = addTask(project, status, user.id)

      addTask(project, status, user.id)

      const rows = await service.findReportTasks(project.id, [subtask.id, single.id])

      expect(rows.map(({ id }) => id).toSorted()).toEqual(
        [parent.id, subtask.id, single.id].toSorted(),
      )
    })

    test('returns a parent once and skips the tasks of another project', async () => {
      const workspace = addWorkspace('team')
      const project = addProject(workspace.id, 'WEB')
      const other = addProject(workspace.id, 'OTH')
      const user = addUser('Owen')
      const parent = addTask(project, addStatus(project.id, 'a').id, user.id)
      const foreign = addTask(other, addStatus(other.id, 'a').id, user.id)

      const rows = await service.findReportTasks(project.id, [parent.id, foreign.id])

      expect(rows.map(({ id }) => id)).toEqual([parent.id])
    })

    test('answers an empty list for no tasks without asking the database', async () => {
      const workspace = addWorkspace('team')
      const project = addProject(workspace.id, 'WEB')

      expect(await service.findReportTasks(project.id, [])).toEqual([])
      expect(fakePrisma.task.findMany).not.toHaveBeenCalled()
    })
  })

  describe('presentInProject', () => {
    test('presents a task of the project under its key', async () => {
      const workspace = addWorkspace('team')
      const project = addProject(workspace.id, 'WEB')
      const user = addUser('Owen')
      const task = addTask(project, addStatus(project.id, 'a').id, user.id)
      const presentTask = vi
        .spyOn(service, 'presentTask')
        .mockResolvedValue({ id: task.id } as Task)

      const presented = await service.presentInProject('WEB', project.id, task.id)

      expect(presented).toEqual({ id: task.id })
      expect(presentTask).toHaveBeenCalledWith(
        'WEB',
        expect.objectContaining({ id: task.id }),
      )
    })

    test('answers null for a task of another project', async () => {
      const workspace = addWorkspace('team')
      const project = addProject(workspace.id, 'WEB')
      const user = addUser('Owen')
      const task = addTask(project, addStatus(project.id, 'a').id, user.id)

      expect(
        await service.presentInProject('WEB', 'other-project', task.id),
      ).toBeNull()
    })

    test('answers null for a task that does not exist', async () => {
      expect(
        await service.presentInProject('WEB', 'any', crypto.randomUUID()),
      ).toBeNull()
    })
  })
})
