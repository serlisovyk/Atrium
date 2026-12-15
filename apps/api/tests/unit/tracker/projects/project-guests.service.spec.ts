import { Test } from '@nestjs/testing'
import { beforeAll, beforeEach, describe, expect, test } from 'vitest'
import { AuditService } from '@modules/audit'
import { RealtimeService } from '@modules/realtime'
import { ProjectGuestsService } from '@modules/tracker/projects'
import { ProjectGuestsRepository } from '@modules/tracker/projects/guests/project-guests.repository'
import { ProjectsRepository } from '@modules/tracker/projects/projects.repository'
import { TaskTimersService } from '@modules/tracker/task-timers'
import { TaskCascadeService } from '@modules/tracker/tasks/cascade'
import { WorkspaceAccessService } from '@modules/workspaces/access'
import { PrismaService } from '@common/prisma'
import { db, fakePrisma, resetFakePrisma } from '../../../support/fake-prisma'
import {
  addProject,
  addProjectGuest,
  addUser,
  addWorkspace,
  join,
  seedTeam,
} from '../../../support/seed'

let service: ProjectGuestsService

beforeAll(async () => {
  const moduleRef = await Test.createTestingModule({
    providers: [
      ProjectGuestsService,
      ProjectGuestsRepository,
      ProjectsRepository,
      { provide: PrismaService, useValue: fakePrisma },
      { provide: AuditService, useValue: {} },
      { provide: TaskCascadeService, useValue: {} },
      { provide: RealtimeService, useValue: {} },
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
      const { teamId, users } = seedTeam('team')
      const web = addProject(teamId, 'WEB')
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
      const { teamId, users } = seedTeam('team')
      const other = addWorkspace('other')
      join(users.guest.id, other.id, 'guest')
      const web = addProject(teamId, 'WEB')
      const foreign = addProject(other.id, 'APP')
      addProjectGuest(web, users.guest.id)
      addProjectGuest(foreign, users.guest.id)

      await service.removeFromAll(teamId, users.guest.id)

      expect(guestProjectIdsOf(users.guest.id)).toEqual([foreign.id])
    })
  })
})
