import { Test } from '@nestjs/testing'
import { beforeAll, beforeEach, describe, expect, test } from 'vitest'
import { TaskLinksService } from '@modules/tracker/tasks/links'
import { TaskLinksRepository } from '@modules/tracker/tasks/links/task-links.repository'
import { PrismaService } from '@common/prisma'
import { db, fakePrisma, resetFakePrisma } from '../../../support/fake-prisma'
import { addTask, addTaskLink } from '../../../support/seed'
import { seedLinkedTasks } from '../../../support/tasks'

let service: TaskLinksService

beforeAll(async () => {
  const moduleRef = await Test.createTestingModule({
    providers: [
      TaskLinksService,
      TaskLinksRepository,
      { provide: PrismaService, useValue: fakePrisma },
    ],
  }).compile()

  service = moduleRef.get(TaskLinksService)
})

beforeEach(() => resetFakePrisma())

describe('TaskLinksService', () => {
  describe('findBlockedIds', () => {
    test('asks the database nothing for no tasks', async () => {
      expect(await service.findBlockedIds([])).toEqual(new Set())
      expect(fakePrisma.taskLink.findMany).not.toHaveBeenCalled()
    })

    test('names the tasks that an open task blocks and no others', async () => {
      const { project, backlog, users, first, second } = seedLinkedTasks()

      const third = addTask(project, backlog, users.owner.id)

      addTaskLink(first.id, second.id, 'blocks', first.creatorId)
      addTaskLink(first.id, third.id, 'relates', first.creatorId)

      const blocked = await service.findBlockedIds([first.id, second.id, third.id])

      expect(blocked).toEqual(new Set([second.id]))
    })

    test('does not count a blocker that is closed', async () => {
      const { first, second } = seedLinkedTasks()

      first.closedAt = new Date()

      addTaskLink(first.id, second.id, 'blocks', first.creatorId)

      expect(await service.findBlockedIds([second.id])).toEqual(new Set())
    })
  })

  describe('create', () => {
    test('puts the smaller id of a relation first', async () => {
      const { first, second } = seedLinkedTasks()

      const link = await service.create({
        type: 'relates',
        sourceTaskId: second.id,
        targetTaskId: first.id,
        createdById: first.creatorId,
      })

      const [low, high] = [first.id, second.id].toSorted()

      expect(link).toMatchObject({ fromTaskId: low, toTaskId: high })
      expect(db.taskLinks).toHaveLength(1)
    })
  })
})
