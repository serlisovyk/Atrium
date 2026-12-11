import { NotFoundException } from '@nestjs/common'
import { Test } from '@nestjs/testing'
import { beforeAll, beforeEach, describe, expect, test } from 'vitest'
import { RealtimeService } from '@modules/realtime'
import { LabelsService } from '@modules/tracker/labels'
import { ProjectsService } from '@modules/tracker/projects'
import { ProjectAccessService } from '@modules/tracker/projects/access'
import { StatusesService } from '@modules/tracker/statuses'
import { TasksService } from '@modules/tracker/tasks'
import { TaskHistoryService } from '@modules/tracker/tasks/history'
import { PrismaService } from '@common/prisma'
import { fakePrisma, resetFakePrisma } from '../../../support/fake-prisma'
import {
  addProject,
  addStatus,
  addTask,
  addUser,
  addWorkspace,
} from '../../../support/seed'

let service: TasksService

beforeAll(async () => {
  const moduleRef = await Test.createTestingModule({
    providers: [
      TasksService,
      { provide: PrismaService, useValue: fakePrisma },
      { provide: ProjectAccessService, useValue: {} },
      { provide: ProjectsService, useValue: {} },
      { provide: StatusesService, useValue: {} },
      { provide: LabelsService, useValue: {} },
      { provide: TaskHistoryService, useValue: {} },
      { provide: RealtimeService, useValue: {} },
    ],
  }).compile()

  service = moduleRef.get(TasksService)
})

beforeEach(() => resetFakePrisma())

describe('TasksService', () => {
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
})
