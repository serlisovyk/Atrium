import { BadRequestException, ConflictException } from '@nestjs/common'
import { Test } from '@nestjs/testing'
import { beforeAll, beforeEach, describe, expect, test, vi } from 'vitest'
import { PROJECTS_PER_WORKSPACE_MAX } from '@atrium/shared'
import { UsersService } from '@modules/identity/users'
import { LabelsService } from '@modules/tracker/labels'
import { ProjectsSetupService } from '@modules/tracker/projects/projects-setup.service'
import { ProjectsRepository } from '@modules/tracker/projects/projects.repository'
import { StatusesService } from '@modules/tracker/statuses'
import { PrismaService } from '@common/prisma'
import { PROJECT_KEY, TEAM_SLUG } from '@tests/support/constants'
import { fakePrisma, resetFakePrisma } from '@tests/support/fake-prisma'
import { addProject } from '@tests/support/seed/projects'
import { addWorkspace } from '@tests/support/seed/workspaces'

const statuses = { createDefaults: vi.fn(), copy: vi.fn() }
const labels = { copy: vi.fn() }
const users = { findLanguage: vi.fn() }

let service: ProjectsSetupService

beforeAll(async () => {
  const moduleRef = await Test.createTestingModule({
    providers: [
      ProjectsSetupService,
      ProjectsRepository,
      { provide: PrismaService, useValue: fakePrisma },
      { provide: StatusesService, useValue: statuses },
      { provide: LabelsService, useValue: labels },
      { provide: UsersService, useValue: users },
    ],
  }).compile()

  service = moduleRef.get(ProjectsSetupService)
})

beforeEach(() => {
  resetFakePrisma()
  vi.clearAllMocks()
})

describe('ProjectsSetupService', () => {
  describe('assertUnderLimit', () => {
    test('passes while the workspace has room for another project', async () => {
      const workspace = addWorkspace(TEAM_SLUG)
      addProject(workspace.id, PROJECT_KEY)

      await expect(service.assertUnderLimit(workspace.id)).resolves.toBeUndefined()
    })

    test('rejects a workspace that holds the most projects', async () => {
      const workspace = addWorkspace(TEAM_SLUG)

      for (let index = 0; index < PROJECTS_PER_WORKSPACE_MAX; index += 1) {
        addProject(workspace.id, `P${index}`)
      }

      await expect(service.assertUnderLimit(workspace.id)).rejects.toThrow(
        ConflictException,
      )
    })
  })

  describe('findSourceProjectId', () => {
    test('is null when no source is asked for', async () => {
      const workspace = addWorkspace(TEAM_SLUG)

      expect(await service.findSourceProjectId(workspace.id, undefined)).toBeNull()
    })

    test('is the id of the project with that key in the workspace', async () => {
      const workspace = addWorkspace(TEAM_SLUG)
      const project = addProject(workspace.id, PROJECT_KEY)

      expect(await service.findSourceProjectId(workspace.id, PROJECT_KEY)).toBe(
        project.id,
      )
    })

    test('rejects a key the workspace does not have', async () => {
      const workspace = addWorkspace(TEAM_SLUG)
      const other = addWorkspace('other')
      addProject(other.id, PROJECT_KEY)

      await expect(
        service.findSourceProjectId(workspace.id, PROJECT_KEY),
      ).rejects.toThrow(BadRequestException)
    })
  })

  describe('seed', () => {
    test('gives a project without a source the default statuses in the language of the author', async () => {
      users.findLanguage.mockResolvedValue('uk')

      await service.seed('project', null, 'author')

      expect(users.findLanguage).toHaveBeenCalledWith('author')
      expect(statuses.createDefaults).toHaveBeenCalledWith('project', 'uk')
      expect(statuses.copy).not.toHaveBeenCalled()
    })

    test('copies the statuses and the labels of the source project', async () => {
      await service.seed('project', 'source', 'author')

      expect(statuses.copy).toHaveBeenCalledWith('source', 'project')
      expect(labels.copy).toHaveBeenCalledWith('source', 'project')
      expect(statuses.createDefaults).not.toHaveBeenCalled()
    })
  })
})
