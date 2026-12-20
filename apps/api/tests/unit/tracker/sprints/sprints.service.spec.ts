import { EventEmitter2 } from '@nestjs/event-emitter'
import { Test } from '@nestjs/testing'
import { beforeAll, beforeEach, describe, expect, test } from 'vitest'
import { ProjectsService } from '@modules/tracker/projects'
import { ProjectAccessService } from '@modules/tracker/projects/access'
import { SprintsService } from '@modules/tracker/sprints'
import { SprintsRepository } from '@modules/tracker/sprints/sprints.repository'
import { TaskCascadeService } from '@modules/tracker/tasks/cascade'
import { PrismaService } from '@common/prisma'
import { PROJECT_KEY, TEAM_SLUG } from '@tests/support/constants'
import { fakePrisma, resetFakePrisma } from '@tests/support/fake-prisma'
import { addProject } from '@tests/support/seed/projects'
import { addSprint } from '@tests/support/seed/sprints'
import { addWorkspace } from '@tests/support/seed/workspaces'

let service: SprintsService

beforeAll(async () => {
  const moduleRef = await Test.createTestingModule({
    providers: [
      SprintsService,
      SprintsRepository,
      { provide: PrismaService, useValue: fakePrisma },
      { provide: ProjectAccessService, useValue: {} },
      { provide: ProjectsService, useValue: {} },
      { provide: TaskCascadeService, useValue: {} },
      { provide: EventEmitter2, useValue: {} },
    ],
  }).compile()

  service = moduleRef.get(SprintsService)
})

beforeEach(() => resetFakePrisma())

describe('SprintsService', () => {
  describe('findActive', () => {
    test('returns the active sprint of the project', async () => {
      const workspace = addWorkspace(TEAM_SLUG)
      const project = addProject(workspace.id, PROJECT_KEY, { sprintsEnabled: true })

      addSprint(project, { state: 'completed' })

      const active = addSprint(project, { state: 'active' })

      addSprint(project, { state: 'planned' })

      const sprint = await service.findActive(project.id)

      expect(sprint?.id).toBe(active.id)
    })

    test('answers null without an active sprint, one of another project is not it', async () => {
      const workspace = addWorkspace(TEAM_SLUG)
      const project = addProject(workspace.id, PROJECT_KEY, { sprintsEnabled: true })
      const other = addProject(workspace.id, 'APP', { sprintsEnabled: true })

      addSprint(project, { state: 'planned' })
      addSprint(other, { state: 'active' })

      expect(await service.findActive(project.id)).toBeNull()
    })
  })
})
