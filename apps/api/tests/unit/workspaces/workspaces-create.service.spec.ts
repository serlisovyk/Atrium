import { ConflictException } from '@nestjs/common'
import { Test } from '@nestjs/testing'
import { beforeAll, beforeEach, describe, expect, test, vi } from 'vitest'
import { AUDIT_EVENT_TYPE, WORKSPACE_ROLE } from '@atrium/shared'
import { AuditService } from '@modules/platform/audit'
import { MembersService } from '@modules/workspaces/members'
import { WorkspacesCreateService } from '@modules/workspaces/workspaces/workspaces-create.service'
import { WorkspacesRepository } from '@modules/workspaces/workspaces/workspaces.repository'
import { PrismaService } from '@common/prisma'
import { TEAM_SLUG } from '@tests/support/constants'
import { db, fakePrisma, resetFakePrisma } from '@tests/support/fake-prisma'
import { addUser } from '@tests/support/seed/users'
import { addWorkspace } from '@tests/support/seed/workspaces'

const audit = { record: vi.fn() }
const members = { addOwner: vi.fn() }

let service: WorkspacesCreateService

beforeAll(async () => {
  const moduleRef = await Test.createTestingModule({
    providers: [
      WorkspacesCreateService,
      WorkspacesRepository,
      { provide: PrismaService, useValue: fakePrisma },
      { provide: AuditService, useValue: audit },
      { provide: MembersService, useValue: members },
    ],
  }).compile()

  service = moduleRef.get(WorkspacesCreateService)
})

beforeEach(() => {
  resetFakePrisma()
  vi.clearAllMocks()
})

describe('WorkspacesCreateService', () => {
  describe('create', () => {
    test('creates the workspace under the given slug and makes the user its owner', async () => {
      const user = addUser('Owen')

      const { workspace } = await service.create(user.id, {
        name: 'Team',
        slug: TEAM_SLUG,
      })

      expect(workspace).toMatchObject({
        name: 'Team',
        slug: TEAM_SLUG,
        role: WORKSPACE_ROLE.OWNER,
      })
      expect(members.addOwner).toHaveBeenCalledWith(workspace.id, user.id)
      expect(audit.record).toHaveBeenCalledWith(
        expect.objectContaining({
          type: AUDIT_EVENT_TYPE.WORKSPACE_CREATED,
          actorId: user.id,
          workspaceId: workspace.id,
        }),
      )
    })

    test('rejects a slug that is taken', async () => {
      const user = addUser('Owen')
      addWorkspace(TEAM_SLUG)

      await expect(
        service.create(user.id, { name: 'Team', slug: TEAM_SLUG }),
      ).rejects.toThrow(ConflictException)
      expect(db.workspaces).toHaveLength(1)
    })

    test('takes the slug from the name when none is given', async () => {
      const user = addUser('Owen')

      const { workspace } = await service.create(user.id, { name: 'My Team' })

      expect(workspace.slug).toBe('my-team')
    })

    test('takes the next free slug when the one of the name is taken', async () => {
      const user = addUser('Owen')
      addWorkspace('my-team')

      const { workspace } = await service.create(user.id, { name: 'My Team' })

      expect(workspace.slug).toBe('my-team-2')
    })
  })
})
