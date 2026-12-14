import { Test } from '@nestjs/testing'
import { beforeAll, beforeEach, describe, expect, test } from 'vitest'
import { WORKSPACE_ROLE } from '@atrium/shared'
import { AuditService } from '@modules/audit'
import { RealtimeService } from '@modules/realtime'
import { ProjectGuestsService, ProjectsService } from '@modules/tracker/projects'
import { TaskTimersService } from '@modules/tracker/task-timers'
import { TaskCascadeService } from '@modules/tracker/tasks/cascade'
import { MembersService } from '@modules/workspaces/members'
import { MembershipsRepository } from '@modules/workspaces/members/memberships.repository'
import { PrismaService } from '@common/prisma'
import { db, fakePrisma, resetFakePrisma } from '../../support/fake-prisma'
import { addUser, addWorkspace, join, roleOf, seedTeam } from '../../support/seed'

let service: MembersService

beforeAll(async () => {
  const moduleRef = await Test.createTestingModule({
    providers: [
      MembersService,
      MembershipsRepository,
      { provide: PrismaService, useValue: fakePrisma },
      { provide: AuditService, useValue: {} },
      { provide: TaskCascadeService, useValue: {} },
      { provide: RealtimeService, useValue: {} },
      { provide: TaskTimersService, useValue: {} },
      { provide: ProjectsService, useValue: {} },
      { provide: ProjectGuestsService, useValue: {} },
    ],
  }).compile()

  service = moduleRef.get(MembersService)
})

beforeEach(() => resetFakePrisma())

describe('MembersService', () => {
  describe('findWorkspacesOf', () => {
    test('returns the workspaces of the user with the role, oldest first', async () => {
      const user = addUser('Owen')
      const first = addWorkspace('first', 'First')
      const second = addWorkspace('second', 'Second')
      const foreign = addWorkspace('foreign')
      join(user.id, first.id, WORKSPACE_ROLE.OWNER)
      join(user.id, second.id, WORKSPACE_ROLE.GUEST)
      join(addUser('Sam').id, foreign.id, WORKSPACE_ROLE.OWNER)

      const rows = await service.findWorkspacesOf(user.id)

      expect(rows.map(({ role, workspace }) => [role, workspace.slug])).toEqual([
        [WORKSPACE_ROLE.OWNER, 'first'],
        [WORKSPACE_ROLE.GUEST, 'second'],
      ])
    })
  })

  describe('findUserIds', () => {
    test('returns the ids of every member of the workspace', async () => {
      const { teamId, users } = seedTeam('team')
      seedTeam('other')

      const userIds = await service.findUserIds(teamId)

      expect(userIds.toSorted()).toEqual(
        Object.values(users)
          .map(({ id }) => id)
          .toSorted(),
      )
    })
  })

  describe('promoteToOwner', () => {
    test('makes a member the owner', async () => {
      const { teamId, users } = seedTeam('team')

      expect(await service.promoteToOwner(teamId, users.member.id)).toBe(true)
      expect(roleOf(users.member.id, teamId)).toBe(WORKSPACE_ROLE.OWNER)
    })

    test('is false for the owner or a stranger', async () => {
      const { teamId, users } = seedTeam('team')
      const stranger = addUser('Sam')

      expect(await service.promoteToOwner(teamId, users.owner.id)).toBe(false)
      expect(await service.promoteToOwner(teamId, stranger.id)).toBe(false)
    })
  })

  describe('demoteOwner', () => {
    test('makes the owner an admin', async () => {
      const { teamId, users } = seedTeam('team')

      expect(await service.demoteOwner(teamId, users.owner.id)).toBe(true)
      expect(roleOf(users.owner.id, teamId)).toBe(WORKSPACE_ROLE.ADMIN)
    })

    test('is false for a user who is not the owner', async () => {
      const { teamId, users } = seedTeam('team')

      expect(await service.demoteOwner(teamId, users.admin.id)).toBe(false)
      expect(roleOf(users.admin.id, teamId)).toBe(WORKSPACE_ROLE.ADMIN)
    })
  })

  describe('addOwner', () => {
    test('adds the user as the owner of the workspace', async () => {
      const user = addUser('Owen')
      const workspace = addWorkspace('team')

      await service.addOwner(workspace.id, user.id)

      expect(roleOf(user.id, workspace.id)).toBe(WORKSPACE_ROLE.OWNER)
    })
  })

  describe('join', () => {
    test('adds the user with the role', async () => {
      const user = addUser('Mia')
      const workspace = addWorkspace('team')

      expect(await service.join(workspace.id, user.id, WORKSPACE_ROLE.MEMBER)).toBe(
        true,
      )
      expect(roleOf(user.id, workspace.id)).toBe(WORKSPACE_ROLE.MEMBER)
    })

    test('is false and keeps the role of a member', async () => {
      const { teamId, users } = seedTeam('team')

      expect(await service.join(teamId, users.admin.id, WORKSPACE_ROLE.GUEST)).toBe(
        false,
      )
      expect(roleOf(users.admin.id, teamId)).toBe(WORKSPACE_ROLE.ADMIN)
      expect(
        db.memberships.filter(({ workspaceId }) => workspaceId === teamId),
      ).toHaveLength(4)
    })
  })
})
