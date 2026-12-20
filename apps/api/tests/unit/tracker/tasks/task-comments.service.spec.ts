import { EventEmitter2 } from '@nestjs/event-emitter'
import { Test } from '@nestjs/testing'
import { beforeAll, beforeEach, describe, expect, test } from 'vitest'
import { ProjectAccessService } from '@modules/tracker/projects/access'
import { TasksReadService } from '@modules/tracker/tasks'
import { TaskCommentsService } from '@modules/tracker/tasks/comments'
import { TaskCommentsRepository } from '@modules/tracker/tasks/comments/task-comments.repository'
import { WorkspaceAccessService } from '@modules/workspaces/access'
import { PrismaService } from '@common/prisma'
import { PROJECT_KEY, TEAM_SLUG } from '@tests/support/constants'
import { fakePrisma, resetFakePrisma } from '@tests/support/fake-prisma'
import { addProject, addStatus } from '@tests/support/seed/projects'
import { addComment, addTask } from '@tests/support/seed/tasks'
import { addUser } from '@tests/support/seed/users'
import { addWorkspace } from '@tests/support/seed/workspaces'

let service: TaskCommentsService

beforeAll(async () => {
  const moduleRef = await Test.createTestingModule({
    providers: [
      TaskCommentsService,
      TaskCommentsRepository,
      { provide: PrismaService, useValue: fakePrisma },
      { provide: ProjectAccessService, useValue: {} },
      { provide: EventEmitter2, useValue: {} },
      { provide: TasksReadService, useValue: {} },
      { provide: WorkspaceAccessService, useValue: {} },
    ],
  }).compile()

  service = moduleRef.get(TaskCommentsService)
})

beforeEach(() => resetFakePrisma())

function seedTasks() {
  const workspace = addWorkspace(TEAM_SLUG)
  const project = addProject(workspace.id, PROJECT_KEY)
  const status = addStatus(project.id, 'a')
  const user = addUser('Owen')
  const task = addTask(project, status.id, user.id)
  const otherTask = addTask(project, status.id, user.id)

  return { user, task, otherTask }
}

describe('TaskCommentsService', () => {
  describe('findFeedPage', () => {
    test('returns the newest comments of the task first, up to the size', async () => {
      const { user, task, otherTask } = seedTasks()
      addComment(task.id, user.id, { createdAt: new Date('2026-01-01') })
      const middle = addComment(task.id, user.id, {
        createdAt: new Date('2026-01-02'),
      })
      const newest = addComment(task.id, user.id, {
        body: 'Newest',
        createdAt: new Date('2026-01-03'),
      })
      addComment(otherTask.id, user.id, { createdAt: new Date('2026-01-04') })

      const comments = await service.findFeedPage(task.id, 2)

      expect(comments.map(({ id }) => id)).toEqual([newest.id, middle.id])
      expect(comments[0]).toEqual({
        id: newest.id,
        authorId: user.id,
        body: 'Newest',
        createdAt: newest.createdAt,
        editedAt: null,
      })
    })

    test('returns only the comments older than the cursor', async () => {
      const { user, task } = seedTasks()
      const createdAt = new Date('2026-01-02')
      const oldest = addComment(task.id, user.id, {
        createdAt: new Date('2026-01-01'),
      })
      const tied = addComment(task.id, user.id, { createdAt, id: 'a' })
      addComment(task.id, user.id, { createdAt, id: 'b' })
      addComment(task.id, user.id, { createdAt: new Date('2026-01-03') })

      const comments = await service.findFeedPage(task.id, 10, {
        createdAt,
        id: 'b',
      })

      expect(comments.map(({ id }) => id)).toEqual([tied.id, oldest.id])
    })
  })
})
