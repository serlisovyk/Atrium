import { ConflictException, NotFoundException } from '@nestjs/common'
import { Test } from '@nestjs/testing'
import { beforeAll, beforeEach, describe, expect, test } from 'vitest'
import { ERROR_CODE, WORKSPACE_ROLE } from '@atrium/shared'
import { ProjectAccessService } from '@modules/tracker/projects/access'
import { ProjectAccessRepository } from '@modules/tracker/projects/access/project-access.repository'
import {
  WorkspaceAccessService,
  type WorkspaceContext,
} from '@modules/workspaces/access'
import { WorkspaceAccessRepository } from '@modules/workspaces/access/workspace-access.repository'
import { PrismaService } from '@common/prisma'
import { TEAM_SLUG } from '@tests/support/constants'
import { db, fakePrisma, resetFakePrisma } from '@tests/support/fake-prisma'
import { addProject, addProjectGuest } from '@tests/support/seed/projects'
import { addUser } from '@tests/support/seed/users'
import { addWorkspace, join, seedTeam } from '@tests/support/seed/workspaces'

let service: ProjectAccessService

beforeAll(async () => {
  const moduleRef = await Test.createTestingModule({
    providers: [
      ProjectAccessService,
      ProjectAccessRepository,
      WorkspaceAccessService,
      WorkspaceAccessRepository,
      { provide: PrismaService, useValue: fakePrisma },
    ],
  }).compile()

  service = moduleRef.get(ProjectAccessService)
})

beforeEach(() => resetFakePrisma())

function contextOf(
  teamId: string,
  role: WorkspaceContext['role'],
): WorkspaceContext {
  const workspace = db.workspaces.find(({ id }) => id === teamId)

  if (!workspace) throw new Error('No such workspace')

  return { workspace, role }
}

function seedProjects() {
  const { teamId, users } = seedTeam(TEAM_SLUG)
  const open = addProject(teamId, 'OPN')
  const hidden = addProject(teamId, 'HID')

  addProjectGuest(open, users.guest.id)

  return { teamId, users, open, hidden }
}

describe('ProjectAccessService', () => {
  describe('findVisible', () => {
    test.each([WORKSPACE_ROLE.OWNER, WORKSPACE_ROLE.ADMIN, WORKSPACE_ROLE.MEMBER])(
      'gives every project of the workspace to the role %s',
      async (role) => {
        const { teamId, users, hidden } = seedProjects()

        const project = await service.findVisible(
          contextOf(teamId, role),
          users[role].id,
          'HID',
        )

        expect(project.id).toBe(hidden.id)
      },
    )

    test('gives a guest the project they were added to', async () => {
      const { teamId, users, open } = seedProjects()

      const project = await service.findVisible(
        contextOf(teamId, WORKSPACE_ROLE.GUEST),
        users.guest.id,
        'OPN',
      )

      expect(project.id).toBe(open.id)
    })

    test('answers 404 to a guest for another project of the workspace', async () => {
      const { teamId, users } = seedProjects()

      await expect(
        service.findVisible(
          contextOf(teamId, WORKSPACE_ROLE.GUEST),
          users.guest.id,
          'HID',
        ),
      ).rejects.toThrow(NotFoundException)
    })

    test('answers 404 for a key of another workspace', async () => {
      const { teamId, users } = seedProjects()
      const other = addWorkspace('other')
      addProject(other.id, 'FOR')

      await expect(
        service.findVisible(
          contextOf(teamId, WORKSPACE_ROLE.OWNER),
          users.owner.id,
          'FOR',
        ),
      ).rejects.toThrow(NotFoundException)
    })

    test('answers 404 for an unknown key', async () => {
      const { teamId, users } = seedProjects()

      await expect(
        service.findVisible(
          contextOf(teamId, WORKSPACE_ROLE.OWNER),
          users.owner.id,
          'NOPE',
        ),
      ).rejects.toThrow(NotFoundException)
    })

    test('returns only the selected fields of the project', async () => {
      const { teamId, users } = seedProjects()

      const project = await service.findVisible(
        contextOf(teamId, WORKSPACE_ROLE.OWNER),
        users.owner.id,
        'OPN',
      )

      expect(Object.keys(project).sort()).toEqual([
        'archivedAt',
        'createdAt',
        'description',
        'id',
        'key',
        'name',
        'sprintsEnabled',
        'updatedAt',
      ])
    })
  })

  describe('findVisibleToEditor', () => {
    test.each([WORKSPACE_ROLE.OWNER, WORKSPACE_ROLE.ADMIN])(
      'gives the project to the role %s',
      async (role) => {
        const { teamId, users, hidden } = seedProjects()

        const project = await service.findVisibleToEditor(
          contextOf(teamId, role),
          users[role].id,
          'HID',
        )

        expect(project.id).toBe(hidden.id)
      },
    )

    test.each([WORKSPACE_ROLE.MEMBER, WORKSPACE_ROLE.GUEST])(
      'answers 404 to the role %s even for a project they can open',
      async (role) => {
        const { teamId, users } = seedProjects()

        await expect(
          service.findVisibleToEditor(
            contextOf(teamId, role),
            users[role].id,
            'OPN',
          ),
        ).rejects.toThrow(NotFoundException)
      },
    )

    test('answers 404 for a project the workspace does not have', async () => {
      const { teamId, users } = seedProjects()

      await expect(
        service.findVisibleToEditor(
          contextOf(teamId, WORKSPACE_ROLE.OWNER),
          users.owner.id,
          'NOPE',
        ),
      ).rejects.toThrow(NotFoundException)
    })
  })

  describe('findForWrite', () => {
    test('returns an active project', async () => {
      const { teamId, users, open } = seedProjects()

      const project = await service.findForWrite(
        contextOf(teamId, WORKSPACE_ROLE.OWNER),
        users.owner.id,
        'OPN',
      )

      expect(project.id).toBe(open.id)
    })

    test('answers 409 with PROJECT_ARCHIVED for an archived project', async () => {
      const { teamId, users } = seedProjects()
      addProject(teamId, 'OLD', { archivedAt: new Date() })

      const result = service.findForWrite(
        contextOf(teamId, WORKSPACE_ROLE.OWNER),
        users.owner.id,
        'OLD',
      )

      await expect(result).rejects.toThrow(ConflictException)
      await expect(result).rejects.toMatchObject({
        response: { code: ERROR_CODE.PROJECT_ARCHIVED },
      })
    })

    test('answers 404, not 409, to a guest without access to an archived project', async () => {
      const { teamId, users } = seedProjects()
      addProject(teamId, 'OLD', { archivedAt: new Date() })

      await expect(
        service.findForWrite(
          contextOf(teamId, WORKSPACE_ROLE.GUEST),
          users.guest.id,
          'OLD',
        ),
      ).rejects.toThrow(NotFoundException)
    })

    test('answers 404 for a key of another workspace', async () => {
      const { teamId, users } = seedProjects()
      const other = addWorkspace('other')
      addProject(other.id, 'FOR')

      await expect(
        service.findForWrite(
          contextOf(teamId, WORKSPACE_ROLE.OWNER),
          users.owner.id,
          'FOR',
        ),
      ).rejects.toThrow(NotFoundException)
    })
  })

  describe('canSee', () => {
    test.each([WORKSPACE_ROLE.OWNER, WORKSPACE_ROLE.ADMIN, WORKSPACE_ROLE.MEMBER])(
      'is true for the role %s on any project',
      async (role) => {
        const { users, hidden } = seedProjects()

        expect(await service.canSee(users[role].id, hidden.id)).toBe(true)
      },
    )

    test('is true for a guest of the project', async () => {
      const { users, open } = seedProjects()

      expect(await service.canSee(users.guest.id, open.id)).toBe(true)
    })

    test('is false for a guest of another project', async () => {
      const { users, hidden } = seedProjects()

      expect(await service.canSee(users.guest.id, hidden.id)).toBe(false)
    })

    test('is false for a stranger', async () => {
      const { open } = seedProjects()
      const stranger = addUser('Sam')

      expect(await service.canSee(stranger.id, open.id)).toBe(false)
    })

    test('is false for a member of another workspace', async () => {
      const { users, open } = seedProjects()
      const other = addWorkspace('other')
      const outsider = addUser('Olga')
      join(outsider.id, other.id, WORKSPACE_ROLE.OWNER)

      expect(await service.canSee(outsider.id, open.id)).toBe(false)
      expect(await service.canSee(users.owner.id, open.id)).toBe(true)
    })

    test('is false for an unknown project id', async () => {
      const { users } = seedProjects()

      expect(await service.canSee(users.owner.id, 'missing')).toBe(false)
    })

    test('is true for an archived project: reading is allowed', async () => {
      const { teamId, users } = seedProjects()
      const archived = addProject(teamId, 'OLD', { archivedAt: new Date() })

      expect(await service.canSee(users.member.id, archived.id)).toBe(true)
    })
  })
})
