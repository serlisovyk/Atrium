import { ForbiddenException, NotFoundException } from '@nestjs/common'
import { EventEmitter2 } from '@nestjs/event-emitter'
import { Test } from '@nestjs/testing'
import { beforeAll, beforeEach, describe, expect, test, vi } from 'vitest'
import { AUDIT_EVENT_TYPE, WORKSPACE_ROLE, type WorkspaceRole } from '@atrium/shared'
import { AuditService } from '@modules/platform/audit'
import { ProjectGuestsService, ProjectsService } from '@modules/tracker/projects'
import { TaskTimersService } from '@modules/tracker/task-timers'
import { TaskCascadeService } from '@modules/tracker/tasks/cascade'
import type { WorkspaceContext } from '@modules/workspaces/access'
import { MembersService } from '@modules/workspaces/members'
import { MembersRoleService } from '@modules/workspaces/members/members-role.service'
import { MembersRepository } from '@modules/workspaces/members/members.repository'
import { PrismaService } from '@common/prisma'
import { MEMBER_BUS_EVENT } from '@shared/constants'
import { db, fakePrisma, resetFakePrisma } from '@tests/support/fake-prisma'
import { NO_AVATARS_PROVIDERS } from '@tests/support/fakes/no-avatars'
import { addUser } from '@tests/support/seed/users'
import { roleOf, seedTeam } from '@tests/support/seed/workspaces'

const PROJECT_IDS = ['project-a', 'project-b']

const bus = { emitAsync: vi.fn() }
const audit = { record: vi.fn() }
const cascade = { clearAssigneeInWorkspace: vi.fn() }
const timers = { closeOfUserInWorkspace: vi.fn(), announceStops: vi.fn() }
const guests = { removeFromAll: vi.fn() }
const projects = { findIds: vi.fn() }

let service: MembersRoleService

beforeAll(async () => {
  const moduleRef = await Test.createTestingModule({
    providers: [
      ...NO_AVATARS_PROVIDERS,
      MembersRoleService,
      MembersService,
      MembersRepository,
      { provide: PrismaService, useValue: fakePrisma },
      { provide: AuditService, useValue: audit },
      { provide: TaskCascadeService, useValue: cascade },
      { provide: EventEmitter2, useValue: bus },
      { provide: TaskTimersService, useValue: timers },
      { provide: ProjectsService, useValue: projects },
      { provide: ProjectGuestsService, useValue: guests },
    ],
  }).compile()

  service = moduleRef.get(MembersRoleService)
})

beforeEach(() => {
  resetFakePrisma()
  vi.clearAllMocks()
  cascade.clearAssigneeInWorkspace.mockResolvedValue(['project-a'])
  timers.closeOfUserInWorkspace.mockResolvedValue([])
  projects.findIds.mockResolvedValue(PROJECT_IDS)
})

function contextOf(teamId: string, role: WorkspaceRole): WorkspaceContext {
  const workspace = db.workspaces.find(({ id }) => id === teamId)

  if (!workspace) throw new Error('The workspace is not seeded')

  return { workspace, role }
}

describe('MembersRoleService', () => {
  describe('changeRole', () => {
    test('changes the role, records it and tells the others', async () => {
      const { teamId, users } = seedTeam()
      const context = contextOf(teamId, WORKSPACE_ROLE.OWNER)

      const { member } = await service.changeRole(
        context,
        users.owner.id,
        users.member.id,
        { role: WORKSPACE_ROLE.ADMIN },
      )

      expect(member).toMatchObject({
        userId: users.member.id,
        role: WORKSPACE_ROLE.ADMIN,
      })
      expect(roleOf(users.member.id, teamId)).toBe(WORKSPACE_ROLE.ADMIN)
      expect(audit.record).toHaveBeenCalledWith(
        expect.objectContaining({
          type: AUDIT_EVENT_TYPE.MEMBER_ROLE_CHANGED,
          targetId: users.member.id,
          details: { from: WORKSPACE_ROLE.MEMBER, to: WORKSPACE_ROLE.ADMIN },
        }),
      )
      expect(bus.emitAsync).toHaveBeenCalledWith(MEMBER_BUS_EVENT.ROLE_CHANGED, {
        workspaceId: teamId,
        userId: users.member.id,
        resyncProjectIds: [],
        isAccessRevoked: false,
        projectIds: PROJECT_IDS,
      })
      expect(cascade.clearAssigneeInWorkspace).not.toHaveBeenCalled()
      expect(timers.closeOfUserInWorkspace).not.toHaveBeenCalled()
    })

    test('makes a guest: clears the assignee, stops the timers and revokes the access', async () => {
      const { teamId, users } = seedTeam()
      const context = contextOf(teamId, WORKSPACE_ROLE.OWNER)
      const closed = [{ timer: { id: 'timer' }, entry: null }]
      timers.closeOfUserInWorkspace.mockResolvedValue(closed)

      await service.changeRole(context, users.owner.id, users.member.id, {
        role: WORKSPACE_ROLE.GUEST,
      })

      expect(cascade.clearAssigneeInWorkspace).toHaveBeenCalledWith(
        users.member.id,
        teamId,
        users.owner.id,
      )
      expect(bus.emitAsync).toHaveBeenCalledWith(
        MEMBER_BUS_EVENT.ROLE_CHANGED,
        expect.objectContaining({
          resyncProjectIds: ['project-a'],
          isAccessRevoked: true,
        }),
      )
      expect(timers.announceStops).toHaveBeenCalledWith(closed)
    })

    test('makes a guest a member: drops the project access of the guest', async () => {
      const { teamId, users } = seedTeam()
      const context = contextOf(teamId, WORKSPACE_ROLE.OWNER)

      await service.changeRole(context, users.owner.id, users.guest.id, {
        role: WORKSPACE_ROLE.MEMBER,
      })

      expect(guests.removeFromAll).toHaveBeenCalledWith(teamId, users.guest.id)
      expect(timers.closeOfUserInWorkspace).not.toHaveBeenCalled()
    })

    test('rejects a change the actor may not make', async () => {
      const { teamId, users } = seedTeam()
      const context = contextOf(teamId, WORKSPACE_ROLE.MEMBER)

      await expect(
        service.changeRole(context, users.member.id, users.admin.id, {
          role: WORKSPACE_ROLE.GUEST,
        }),
      ).rejects.toThrow(ForbiddenException)
      expect(roleOf(users.admin.id, teamId)).toBe(WORKSPACE_ROLE.ADMIN)
    })

    test('rejects a user who is not a member', async () => {
      const { teamId, users } = seedTeam()
      const context = contextOf(teamId, WORKSPACE_ROLE.OWNER)
      const stranger = addUser('Sam')

      await expect(
        service.changeRole(context, users.owner.id, stranger.id, {
          role: WORKSPACE_ROLE.GUEST,
        }),
      ).rejects.toThrow(NotFoundException)
    })
  })
})
