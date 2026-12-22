import { EventEmitter2 } from '@nestjs/event-emitter'
import { Test } from '@nestjs/testing'
import { beforeAll, beforeEach, describe, expect, test } from 'vitest'
import { SavedService } from '@modules/activity/saved'
import { UsersService } from '@modules/identity/users'
import { AuditService } from '@modules/platform/audit'
import { IconUrlsService } from '@modules/platform/files/icons'
import { LabelsService } from '@modules/tracker/labels'
import { ProjectsService } from '@modules/tracker/projects'
import { ProjectAccessService } from '@modules/tracker/projects/access'
import { ProjectsSetupService } from '@modules/tracker/projects/projects-setup.service'
import { ProjectsRepository } from '@modules/tracker/projects/projects.repository'
import { StatusesService } from '@modules/tracker/statuses'
import { TaskTimersService } from '@modules/tracker/task-timers'
import { WorkspaceAccessService } from '@modules/workspaces/access'
import { PrismaService } from '@common/prisma'
import { PROJECT_KEY, TEAM_SLUG } from '@tests/support/constants'
import { db, fakePrisma, resetFakePrisma } from '@tests/support/fake-prisma'
import { addProject } from '@tests/support/seed/projects'
import { addWorkspace } from '@tests/support/seed/workspaces'

let service: ProjectsService

beforeAll(async () => {
  const moduleRef = await Test.createTestingModule({
    providers: [
      ProjectsService,
      ProjectsRepository,
      ProjectsSetupService,
      { provide: PrismaService, useValue: fakePrisma },
      { provide: IconUrlsService, useValue: {} },
      { provide: AuditService, useValue: {} },
      { provide: EventEmitter2, useValue: {} },
      { provide: TaskTimersService, useValue: {} },
      { provide: SavedService, useValue: {} },
      { provide: ProjectAccessService, useValue: {} },
      { provide: StatusesService, useValue: {} },
      { provide: LabelsService, useValue: {} },
      { provide: UsersService, useValue: {} },
      { provide: WorkspaceAccessService, useValue: {} },
    ],
  }).compile()

  service = moduleRef.get(ProjectsService)
})

beforeEach(() => {
  resetFakePrisma()
  fakePrisma.$queryRaw.mockClear()
})

function counterOf(projectId: string) {
  return db.projects.find(({ id }) => id === projectId)?.taskCounter
}

describe('ProjectsService', () => {
  describe('nextTaskNumber', () => {
    test('increments the task counter of the project and returns it', async () => {
      const workspace = addWorkspace(TEAM_SLUG)
      const project = addProject(workspace.id, PROJECT_KEY, { taskCounter: 4 })
      const otherProject = addProject(workspace.id, 'APP', { taskCounter: 9 })

      expect(await service.nextTaskNumber(project.id)).toBe(5)
      expect(await service.nextTaskNumber(project.id)).toBe(6)
      expect(counterOf(project.id)).toBe(6)
      expect(counterOf(otherProject.id)).toBe(9)
    })
  })

  describe('takeLock', () => {
    test('locks the row of the project for update', async () => {
      const workspace = addWorkspace(TEAM_SLUG)
      const project = addProject(workspace.id, PROJECT_KEY)

      await service.takeLock(project.id)

      expect(fakePrisma.$queryRaw).toHaveBeenCalledTimes(1)
      expect(fakePrisma.$queryRaw).toHaveBeenCalledWith(
        expect.objectContaining({
          sql: expect.stringContaining('FOR UPDATE'),
          values: [project.id],
        }),
      )
    })
  })

  describe('findIds', () => {
    test('returns the ids of every project of the workspace', async () => {
      const workspace = addWorkspace(TEAM_SLUG)
      const otherWorkspace = addWorkspace('other')
      const web = addProject(workspace.id, PROJECT_KEY)
      const archivedProject = addProject(workspace.id, 'OLD', {
        archivedAt: new Date(),
      })
      addProject(otherWorkspace.id, 'APP')

      const projectIds = await service.findIds(workspace.id)

      expect(projectIds.toSorted()).toEqual([web.id, archivedProject.id].toSorted())
    })

    test('returns an empty list for a workspace without projects', async () => {
      const workspace = addWorkspace(TEAM_SLUG)

      expect(await service.findIds(workspace.id)).toEqual([])
    })
  })
})
