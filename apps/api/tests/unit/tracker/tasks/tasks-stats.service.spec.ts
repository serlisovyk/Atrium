import { Test } from '@nestjs/testing'
import { beforeAll, beforeEach, describe, expect, test } from 'vitest'
import { TasksStatsService } from '@modules/tracker/tasks'
import { PrismaService } from '@common/prisma'
import { fakePrisma, resetFakePrisma } from '../../../support/fake-prisma'
import {
  addProject,
  addStatus,
  addTask,
  addUser,
  addWorkspace,
} from '../../../support/seed'

let service: TasksStatsService

beforeAll(async () => {
  const moduleRef = await Test.createTestingModule({
    providers: [TasksStatsService, { provide: PrismaService, useValue: fakePrisma }],
  }).compile()

  service = moduleRef.get(TasksStatsService)
})

beforeEach(() => resetFakePrisma())

function seedProjects() {
  const workspace = addWorkspace('team')
  const project = addProject(workspace.id, 'WEB')
  const otherProject = addProject(workspace.id, 'APP')
  const user = addUser('Owen')
  const status = addStatus(project.id, 'a')
  const doneStatus = addStatus(project.id, 'b', { category: 'done' })
  const otherStatus = addStatus(otherProject.id, 'a')

  return { project, otherProject, user, status, doneStatus, otherStatus }
}

describe('TasksStatsService', () => {
  describe('countByStatus', () => {
    test('counts the tasks of the project in each status, subtasks included', async () => {
      const { project, otherProject, user, status, doneStatus, otherStatus } =
        seedProjects()

      const parent = addTask(project, status.id, user.id)

      addTask(project, status.id, user.id, { parentId: parent.id })
      addTask(project, doneStatus.id, user.id)
      addTask(otherProject, otherStatus.id, user.id)

      const counts = await service.countByStatus(project.id)

      expect(counts).toHaveLength(2)
      expect(counts).toContainEqual({ statusId: status.id, count: 2 })
      expect(counts).toContainEqual({ statusId: doneStatus.id, count: 1 })
    })

    test('answers an empty list for a project without tasks', async () => {
      const { project } = seedProjects()

      expect(await service.countByStatus(project.id)).toEqual([])
    })
  })

  describe('countByPriority', () => {
    test('counts the tasks of the project with each priority', async () => {
      const { project, otherProject, user, status, otherStatus } = seedProjects()

      addTask(project, status.id, user.id, { priority: 'high' })
      addTask(project, status.id, user.id, { priority: 'high' })
      addTask(project, status.id, user.id)
      addTask(otherProject, otherStatus.id, user.id, { priority: 'urgent' })

      const counts = await service.countByPriority(project.id)

      expect(counts).toHaveLength(2)
      expect(counts).toContainEqual({ priority: 'high', count: 2 })
      expect(counts).toContainEqual({ priority: 'none', count: 1 })
    })
  })

  describe('countOverdue', () => {
    const TODAY = '2026-12-11'

    test('counts the open tasks due before today', async () => {
      const { project, user, status } = seedProjects()

      addTask(project, status.id, user.id, { dueDate: new Date('2026-12-10') })
      addTask(project, status.id, user.id, { dueDate: new Date('2026-11-01') })
      addTask(project, status.id, user.id, { dueDate: new Date(TODAY) })
      addTask(project, status.id, user.id, { dueDate: new Date('2026-12-12') })
      addTask(project, status.id, user.id)

      expect(await service.countOverdue(project.id, TODAY)).toBe(2)
    })

    test('leaves out a closed task and the tasks of another project', async () => {
      const { project, otherProject, user, status, otherStatus } = seedProjects()
      const dueDate = new Date('2026-12-01')

      addTask(project, status.id, user.id, { dueDate, closedAt: new Date() })
      addTask(otherProject, otherStatus.id, user.id, { dueDate })

      expect(await service.countOverdue(project.id, TODAY)).toBe(0)
    })
  })
})
