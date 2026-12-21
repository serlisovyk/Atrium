import { EventEmitter2 } from '@nestjs/event-emitter'
import { Test } from '@nestjs/testing'
import { beforeEach, describe, expect, test, vi } from 'vitest'
import { WORKSPACE_ROLE } from '@atrium/shared'
import { ProjectAccessService } from '@modules/tracker/projects/access'
import { TasksReadService } from '@modules/tracker/tasks'
import { TaskCommentsService } from '@modules/tracker/tasks/comments'
import { TaskCommentsRepository } from '@modules/tracker/tasks/comments/task-comments.repository'
import {
  WorkspaceAccessService,
  type WorkspaceContext,
} from '@modules/workspaces/access'
import { TASK_COMMENT_BUS_EVENT } from '@shared/constants'
import { PROJECT_KEY } from '@tests/support/constants'

const AUTHOR = '0199a1b2-c3d4-7e5f-8a6b-7c8d9e0f1a2a'

const BOB = '0199a1b2-c3d4-7e5f-8a6b-7c8d9e0f1a2b'

const CAROL = '0199a1b2-c3d4-7e5f-8a6b-7c8d9e0f1a2c'

const PROJECT_ID = 'project-id'

const TASK_ID = 'task-id'

const COMMENT_ID = 'comment-id'

const context: WorkspaceContext = {
  workspace: {
    id: 'workspace-id',
    name: 'Team',
    slug: 'team',
    createdAt: new Date('2026-01-01'),
  },
  role: WORKSPACE_ROLE.MEMBER,
}

function mention(userId: string) {
  return `@[Name](user:${userId})`
}

function row(body: string) {
  return {
    id: COMMENT_ID,
    taskId: TASK_ID,
    authorId: AUTHOR,
    body,
    createdAt: new Date('2026-01-01'),
    editedAt: null,
  }
}

const repository = {
  insert: vi.fn(),
  selectInTask: vi.fn(),
  updateBody: vi.fn(),
}

const emitAsync = vi.fn()

const findProjectViewerIds = vi.fn()

let service: TaskCommentsService

beforeEach(async () => {
  vi.resetAllMocks()

  const moduleRef = await Test.createTestingModule({
    providers: [
      TaskCommentsService,
      { provide: TaskCommentsRepository, useValue: repository },
      {
        provide: ProjectAccessService,
        useValue: {
          findForWrite: vi.fn().mockResolvedValue({ id: PROJECT_ID }),
        },
      },
      { provide: EventEmitter2, useValue: { emitAsync } },
      {
        provide: TasksReadService,
        useValue: { findId: vi.fn().mockResolvedValue(TASK_ID) },
      },
      { provide: WorkspaceAccessService, useValue: { findProjectViewerIds } },
    ],
  }).compile()

  service = moduleRef.get(TaskCommentsService)
})

describe('TaskCommentsService, mentions', () => {
  test('create announces the mentioned project viewers after the write', async () => {
    const body = `${mention(BOB)} ${mention(CAROL)}`
    repository.insert.mockResolvedValue(row(body))
    findProjectViewerIds.mockResolvedValue([BOB])

    await service.create(context, AUTHOR, PROJECT_KEY, 1, { body })

    expect(emitAsync).toHaveBeenCalledWith(
      TASK_COMMENT_BUS_EVENT.MENTIONED,
      expect.objectContaining({ userIds: [BOB] }),
    )
  })

  test('create saves nothing when the recipients lookup fails', async () => {
    findProjectViewerIds.mockRejectedValue(new Error('db down'))

    await expect(
      service.create(context, AUTHOR, PROJECT_KEY, 1, { body: mention(BOB) }),
    ).rejects.toThrow('db down')

    expect(repository.insert).not.toHaveBeenCalled()
    expect(emitAsync).not.toHaveBeenCalled()
  })

  test('update saves nothing when the recipients lookup fails', async () => {
    repository.selectInTask.mockResolvedValue(row('old'))
    findProjectViewerIds.mockRejectedValue(new Error('db down'))

    await expect(
      service.change(context, AUTHOR, PROJECT_KEY, 1, COMMENT_ID, {
        body: mention(BOB),
      }),
    ).rejects.toThrow('db down')

    expect(repository.updateBody).not.toHaveBeenCalled()
    expect(emitAsync).not.toHaveBeenCalled()
  })

  test('update announces only the new mentions', async () => {
    const body = `${mention(BOB)} ${mention(CAROL)}`
    repository.selectInTask.mockResolvedValue(row(mention(BOB)))
    repository.updateBody.mockResolvedValue(row(body))
    findProjectViewerIds.mockResolvedValue([BOB, CAROL])

    await service.change(context, AUTHOR, PROJECT_KEY, 1, COMMENT_ID, { body })

    expect(emitAsync).toHaveBeenCalledWith(
      TASK_COMMENT_BUS_EVENT.MENTIONED,
      expect.objectContaining({ userIds: [CAROL] }),
    )
  })

  test('a body without new mentions does not look up the viewers', async () => {
    repository.insert.mockResolvedValue(row('plain'))

    await service.create(context, AUTHOR, PROJECT_KEY, 1, { body: 'plain' })

    expect(findProjectViewerIds).not.toHaveBeenCalled()
  })
})
