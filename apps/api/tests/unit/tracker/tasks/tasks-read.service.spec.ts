import { NotFoundException } from '@nestjs/common'
import { Test } from '@nestjs/testing'
import { beforeAll, beforeEach, describe, expect, test } from 'vitest'
import { ProjectAccessService } from '@modules/tracker/projects/access'
import { TasksReadService } from '@modules/tracker/tasks'
import { TimeEntriesService } from '@modules/tracker/time-entries'
import { PrismaService } from '@common/prisma'
import { fakePrisma, resetFakePrisma } from '../../../support/fake-prisma'
import {
  addProject,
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
      { provide: PrismaService, useValue: fakePrisma },
      { provide: ProjectAccessService, useValue: {} },
      { provide: TimeEntriesService, useValue: {} },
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
})
