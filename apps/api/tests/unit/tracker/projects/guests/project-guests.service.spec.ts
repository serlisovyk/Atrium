import { EventEmitter2 } from '@nestjs/event-emitter'
import { Test } from '@nestjs/testing'
import { beforeAll, beforeEach, describe, expect, test } from 'vitest'
import { AuditService } from '@modules/platform/audit'
import { ProjectGuestsService } from '@modules/tracker/projects'
import { ProjectsRepository } from '@modules/tracker/projects/projects.repository'
import { TaskTimersService } from '@modules/tracker/task-timers'
import { TaskCascadeService } from '@modules/tracker/tasks/cascade'
import { WorkspaceAccessService } from '@modules/workspaces/access'
import { PrismaService } from '@common/prisma'
import { PROJECT_KEY } from '@tests/support/constants'
import { db, fakePrisma, resetFakePrisma } from '@tests/support/fake-prisma'
import { NO_AVATARS_PROVIDERS } from '@tests/support/fakes/no-avatars'
import { addProject, addProjectGuest } from '@tests/support/seed/projects'
import { addUser } from '@tests/support/seed/users'
import { addWorkspace, join, seedTeam } from '@tests/support/seed/workspaces'

let service: ProjectGuestsService

beforeAll(async () => {
  const moduleRef = await Test.createTestingModule({
    providers: [
      ...NO_AVATARS_PROVIDERS,
      ProjectGuestsService,
      ProjectsRepository,
      { provide: PrismaService, useValue: fakePrisma },
      { provide: AuditService, useValue: {} },
      { provide: TaskCascadeService, useValue: {} },
      { provide: EventEmitter2, useValue: {} },
      { provide: TaskTimersService, useValue: {} },
      { provide: WorkspaceAccessService, useValue: {} },
    ],
  }).compile()

  service = moduleRef.get(ProjectGuestsService)
})

beforeEach(() => resetFakePrisma())

function guestProjectIdsOf(userId: string) {
  const membershipIds = db.memberships
    .filter((membership) => membership.userId === userId)
    .map(({ id }) => id)

  return db.projectGuests
    .filter(({ membershipId }) => membershipIds.includes(membershipId))
    .map(({ projectId }) => projectId)
}

describe('ProjectGuestsService', () => {
  describe('removeFromAll', () => {
    test('removes the user from every project of the workspace', async () => {
      const { teamId, users } = seedTeam()
      const web = addProject(teamId, PROJECT_KEY)
      const app = addProject(teamId, 'APP')
      const otherGuest = addUser('Olga')
      join(otherGuest.id, teamId, 'guest')
      addProjectGuest(web, users.guest.id)
      addProjectGuest(app, users.guest.id)
      addProjectGuest(web, otherGuest.id)

      await service.removeFromAll(teamId, users.guest.id)

      expect(guestProjectIdsOf(users.guest.id)).toEqual([])
      expect(guestProjectIdsOf(otherGuest.id)).toEqual([web.id])
    })

    test('keeps the projects of another workspace', async () => {
      const { teamId, users } = seedTeam()
      const other = addWorkspace('other')
      join(users.guest.id, other.id, 'guest')
      const web = addProject(teamId, PROJECT_KEY)
      const foreign = addProject(other.id, 'APP')
      addProjectGuest(web, users.guest.id)
      addProjectGuest(foreign, users.guest.id)

      await service.removeFromAll(teamId, users.guest.id)

      expect(guestProjectIdsOf(users.guest.id)).toEqual([foreign.id])
    })
  })
})
