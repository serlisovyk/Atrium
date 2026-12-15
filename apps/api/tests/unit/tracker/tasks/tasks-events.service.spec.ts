import { Test } from '@nestjs/testing'
import { beforeAll, beforeEach, describe, expect, test, vi } from 'vitest'
import { SOCKET_EVENT } from '@atrium/shared'
import { RealtimeService } from '@modules/realtime'
import { TasksEventsService } from '@modules/tracker/tasks/tasks-events.service'
import { TasksReadService } from '@modules/tracker/tasks/tasks-read.service'
import { TasksRepository } from '@modules/tracker/tasks/tasks.repository'
import { PrismaService } from '@common/prisma'
import { fakePrisma, resetFakePrisma } from '../../../support/fake-prisma'
import {
  addProject,
  addStatus,
  addTask,
  addUser,
  addWorkspace,
} from '../../../support/seed'

const publishToProject = vi.fn()

const presentTask = vi.fn((_key: string, { id }: { id: string }) =>
  Promise.resolve({ id }),
)

let service: TasksEventsService

beforeAll(async () => {
  const moduleRef = await Test.createTestingModule({
    providers: [
      TasksEventsService,
      TasksRepository,
      { provide: PrismaService, useValue: fakePrisma },
      { provide: RealtimeService, useValue: { publishToProject } },
      { provide: TasksReadService, useValue: { presentTask } },
    ],
  }).compile()

  service = moduleRef.get(TasksEventsService)
})

beforeEach(() => {
  resetFakePrisma()
  publishToProject.mockClear()
})

function seedParents() {
  const workspace = addWorkspace('team')
  const project = addProject(workspace.id, 'WEB')
  const status = addStatus(project.id, 'a')
  const user = addUser('Owen')

  return {
    project,
    first: addTask(project, status.id, user.id),
    second: addTask(project, status.id, user.id),
  }
}

describe('TasksEventsService', () => {
  describe('publishTask', () => {
    test('publishes the update of one task of the project', async () => {
      const { project, first } = seedParents()

      await service.publishTask('WEB', project.id, first.id)

      expect(publishToProject.mock.calls).toEqual([
        [
          project.id,
          SOCKET_EVENT.TASK_UPDATED,
          { projectId: project.id, task: { id: first.id } },
        ],
      ])
    })

    test('publishes nothing for a task of another project', async () => {
      const { first } = seedParents()

      await service.publishTask('WEB', 'another-project', first.id)

      expect(publishToProject).not.toHaveBeenCalled()
    })
  })

  describe('publishParents', () => {
    test('publishes the update of each distinct parent once, skipping empty ids', async () => {
      const { project, first, second } = seedParents()

      await service.publishParents('WEB', project.id, [
        first.id,
        null,
        second.id,
        first.id,
      ])

      expect(publishToProject.mock.calls).toEqual([
        [
          project.id,
          SOCKET_EVENT.TASK_UPDATED,
          { projectId: project.id, task: { id: first.id } },
        ],
        [
          project.id,
          SOCKET_EVENT.TASK_UPDATED,
          { projectId: project.id, task: { id: second.id } },
        ],
      ])
    })

    test('publishes nothing for a parent that is not in the project', async () => {
      const { project } = seedParents()

      await service.publishParents('WEB', project.id, [crypto.randomUUID()])

      expect(publishToProject).not.toHaveBeenCalled()
    })
  })
})
