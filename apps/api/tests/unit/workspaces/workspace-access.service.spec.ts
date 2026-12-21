import { ForbiddenException, NotFoundException } from '@nestjs/common'
import { Test } from '@nestjs/testing'
import { beforeAll, beforeEach, describe, expect, test } from 'vitest'
import { WORKSPACE_ROLE } from '@atrium/shared'
import {
  WORKSPACE_FORBIDDEN_MESSAGE,
  WORKSPACE_NOT_FOUND_MESSAGE,
  WorkspaceAccessService,
} from '@modules/workspaces/access'
import { WorkspaceAccessRepository } from '@modules/workspaces/access/workspace-access.repository'
import { PrismaService } from '@common/prisma'
import { PROJECT_KEY, TEAM_SLUG } from '@tests/support/constants'
import { addProject, addProjectGuest } from '@tests/support/seed/projects'
import { addUser } from '@tests/support/seed/users'
import { addWorkspace, join, seedTeam } from '@tests/support/seed/workspaces'
import { fakePrisma, resetFakePrisma } from '../../support/fake-prisma'

let service: WorkspaceAccessService

beforeAll(async () => {
  const moduleRef = await Test.createTestingModule({
    providers: [
      WorkspaceAccessService,
      WorkspaceAccessRepository,
      { provide: PrismaService, useValue: fakePrisma },
    ],
  }).compile()

  service = moduleRef.get(WorkspaceAccessService)
})

beforeEach(() => resetFakePrisma())

describe('WorkspaceAccessService', () => {
  describe('findMember', () => {
    test('returns the id and the role of a member', async () => {
      const { teamId, users } = seedTeam()

      const member = await service.findMember(users.member.id, teamId)

      expect(member).toEqual({ id: expect.any(String), role: WORKSPACE_ROLE.MEMBER })
    })

    test('returns the guest role of a guest', async () => {
      const { teamId, users } = seedTeam()

      const member = await service.findMember(users.guest.id, teamId)

      expect(member?.role).toBe(WORKSPACE_ROLE.GUEST)
    })

    test('returns null for a stranger', async () => {
      const { teamId } = seedTeam()
      const stranger = addUser('Sam')

      expect(await service.findMember(stranger.id, teamId)).toBeNull()
    })

    test('returns null for a member of another workspace', async () => {
      const { users } = seedTeam()
      const other = addWorkspace('other')

      expect(await service.findMember(users.member.id, other.id)).toBeNull()
    })

    test('returns null for an unknown workspace id', async () => {
      const { users } = seedTeam()

      expect(await service.findMember(users.owner.id, 'missing')).toBeNull()
    })
  })

  describe('findContext', () => {
    test('returns the role and the workspace of a member by slug', async () => {
      const { teamId, users } = seedTeam(TEAM_SLUG, 'Team')

      const context = await service.findContext(users.admin.id, TEAM_SLUG)

      expect(context).toEqual({
        role: WORKSPACE_ROLE.ADMIN,
        workspace: {
          id: teamId,
          name: 'Team',
          slug: TEAM_SLUG,
          createdAt: expect.any(Date),
        },
      })
    })

    test('returns the guest role of a guest', async () => {
      const { users } = seedTeam()

      const context = await service.findContext(users.guest.id, TEAM_SLUG)

      expect(context?.role).toBe(WORKSPACE_ROLE.GUEST)
    })

    test('returns null for an unknown slug', async () => {
      const { users } = seedTeam()

      expect(await service.findContext(users.owner.id, 'missing')).toBeNull()
    })

    test('returns null for a member of another workspace', async () => {
      const { users } = seedTeam()
      addWorkspace('other')

      expect(await service.findContext(users.owner.id, 'other')).toBeNull()
    })
  })

  describe('resolveMember', () => {
    test('returns the context of a member when no role is required', async () => {
      const { teamId, users } = seedTeam(TEAM_SLUG, 'Team')

      const context = await service.resolveMember(users.member.id, TEAM_SLUG)

      expect(context).toEqual({
        role: WORKSPACE_ROLE.MEMBER,
        workspace: {
          id: teamId,
          name: 'Team',
          slug: TEAM_SLUG,
          createdAt: expect.any(Date),
        },
      })
    })

    test('returns the context of a member whose role is allowed', async () => {
      const { users } = seedTeam()

      const context = await service.resolveMember(users.admin.id, TEAM_SLUG, [
        WORKSPACE_ROLE.OWNER,
        WORKSPACE_ROLE.ADMIN,
      ])

      expect(context.role).toBe(WORKSPACE_ROLE.ADMIN)
    })

    test('lets a guest in when the list of roles is empty', async () => {
      const { users } = seedTeam()

      const context = await service.resolveMember(users.guest.id, TEAM_SLUG, [])

      expect(context.role).toBe(WORKSPACE_ROLE.GUEST)
    })

    test('throws 404 for a user who is not a member', async () => {
      seedTeam()
      const stranger = addUser('Sam')

      await expect(service.resolveMember(stranger.id, TEAM_SLUG)).rejects.toThrow(
        new NotFoundException(WORKSPACE_NOT_FOUND_MESSAGE),
      )
    })

    test('throws 404 for the workspace of another team and for an unknown slug', async () => {
      const { users } = seedTeam()
      addWorkspace('other')

      await expect(service.resolveMember(users.owner.id, 'other')).rejects.toThrow(
        new NotFoundException(WORKSPACE_NOT_FOUND_MESSAGE),
      )
      await expect(service.resolveMember(users.owner.id, 'missing')).rejects.toThrow(
        new NotFoundException(WORKSPACE_NOT_FOUND_MESSAGE),
      )
    })

    test('throws 403 for a member whose role is not allowed', async () => {
      const { users } = seedTeam()

      await expect(
        service.resolveMember(users.member.id, TEAM_SLUG, [
          WORKSPACE_ROLE.OWNER,
          WORKSPACE_ROLE.ADMIN,
        ]),
      ).rejects.toThrow(new ForbiddenException(WORKSPACE_FORBIDDEN_MESSAGE))
    })
  })

  describe('isFullMember', () => {
    test.each([WORKSPACE_ROLE.OWNER, WORKSPACE_ROLE.ADMIN, WORKSPACE_ROLE.MEMBER])(
      'is true for the role %s',
      async (role) => {
        const { teamId } = seedTeam()
        const person = addUser('Pat')
        join(person.id, teamId, role)

        expect(await service.isFullMember(person.id, teamId)).toBe(true)
      },
    )

    test('is false for a guest', async () => {
      const { teamId, users } = seedTeam()

      expect(await service.isFullMember(users.guest.id, teamId)).toBe(false)
    })

    test('is false for a stranger', async () => {
      const { teamId } = seedTeam()
      const stranger = addUser('Sam')

      expect(await service.isFullMember(stranger.id, teamId)).toBe(false)
    })

    test('is false for a member of another workspace', async () => {
      const { users } = seedTeam()
      const other = addWorkspace('other')

      expect(await service.isFullMember(users.owner.id, other.id)).toBe(false)
    })
  })

  describe('findProjectViewerIds', () => {
    test('returns the full members and the guests of the project', async () => {
      const { teamId, users } = seedTeam()
      const web = addProject(teamId, PROJECT_KEY)
      const app = addProject(teamId, 'APP')
      const otherGuest = addUser('Olga')
      join(otherGuest.id, teamId, WORKSPACE_ROLE.GUEST)
      addProjectGuest(web, users.guest.id)
      addProjectGuest(app, otherGuest.id)
      const other = addWorkspace('other')
      const stranger = addUser('Sam')
      join(stranger.id, other.id, WORKSPACE_ROLE.OWNER)

      const viewerIds = await service.findProjectViewerIds(teamId, web.id)

      expect(viewerIds.toSorted()).toEqual(
        [users.owner.id, users.admin.id, users.member.id, users.guest.id].toSorted(),
      )
    })
  })

  describe('canViewProjects', () => {
    test('answers for each request: full members of the workspace, the guests of the project, nobody else', async () => {
      const { teamId, users } = seedTeam()
      const web = addProject(teamId, PROJECT_KEY)
      const app = addProject(teamId, 'APP')
      addProjectGuest(web, users.guest.id)
      const other = addWorkspace('other')
      const stranger = addUser('Sam')
      join(stranger.id, other.id, WORKSPACE_ROLE.OWNER)

      const answers = await service.canViewProjects([
        { userId: users.member.id, workspaceId: teamId, projectId: app.id },
        { userId: users.guest.id, workspaceId: teamId, projectId: web.id },
        { userId: users.guest.id, workspaceId: teamId, projectId: app.id },
        { userId: stranger.id, workspaceId: teamId, projectId: web.id },
      ])

      expect(answers).toEqual([true, true, false, false])
    })

    test('asks nothing of the database for no requests', async () => {
      expect(await service.canViewProjects([])).toEqual([])
      expect(fakePrisma.membership.findMany).not.toHaveBeenCalled()
    })
  })
})
