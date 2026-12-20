import { EventEmitter2 } from '@nestjs/event-emitter'
import { Test } from '@nestjs/testing'
import { beforeAll, beforeEach, describe, expect, test } from 'vitest'
import { STATUS_CATEGORY } from '@atrium/shared'
import { ProjectAccessService } from '@modules/tracker/projects/access'
import { StatusesService } from '@modules/tracker/statuses'
import { StatusesRepository } from '@modules/tracker/statuses/statuses.repository'
import { TaskCascadeService } from '@modules/tracker/tasks/cascade'
import { PrismaService } from '@common/prisma'
import { PROJECT_KEY, TEAM_SLUG } from '@tests/support/constants'
import { fakePrisma, resetFakePrisma } from '@tests/support/fake-prisma'
import {
  addProject,
  addStatus,
  addStatuses,
  listStatuses,
} from '@tests/support/seed/projects'
import { addWorkspace } from '@tests/support/seed/workspaces'

let service: StatusesService

beforeAll(async () => {
  const moduleRef = await Test.createTestingModule({
    providers: [
      StatusesService,
      StatusesRepository,
      { provide: PrismaService, useValue: fakePrisma },
      { provide: ProjectAccessService, useValue: {} },
      { provide: TaskCascadeService, useValue: {} },
      { provide: EventEmitter2, useValue: {} },
    ],
  }).compile()

  service = moduleRef.get(StatusesService)
})

beforeEach(() => resetFakePrisma())

function seedProjects() {
  const workspace = addWorkspace(TEAM_SLUG)

  const project = addProject(workspace.id, PROJECT_KEY)

  const otherProject = addProject(workspace.id, 'APP')

  return { project, otherProject }
}

describe('StatusesService', () => {
  describe('findAll', () => {
    test('returns the statuses of the project in rank order', async () => {
      const { project, otherProject } = seedProjects()
      const later = addStatus(project.id, 'b', { name: 'Later' })
      const first = addStatus(project.id, 'a', { name: 'First' })
      addStatus(otherProject.id, 'a')

      const statuses = await service.findAll(project.id)

      expect(statuses).toEqual([
        { id: first.id, name: 'First', color: 'gray', category: 'started' },
        { id: later.id, name: 'Later', color: 'gray', category: 'started' },
      ])
    })

    test('returns an empty list for a project without statuses', async () => {
      const { project } = seedProjects()

      expect(await service.findAll(project.id)).toEqual([])
    })
  })

  describe('findByIds', () => {
    test('returns only the asked statuses of the project', async () => {
      const { project, otherProject } = seedProjects()
      const [backlog, started] = addStatuses(project.id, ['backlog', 'started'])
      const [foreign] = addStatuses(otherProject.id, ['done'])

      const statuses = await service.findByIds(project.id, [
        started?.id ?? '',
        foreign?.id ?? '',
      ])

      expect(statuses.map(({ id }) => id)).toEqual([started?.id])
      expect(statuses.map(({ id }) => id)).not.toContain(backlog?.id)
    })

    test('returns an empty list for no ids', async () => {
      const { project } = seedProjects()
      addStatuses(project.id, ['backlog'])

      expect(await service.findByIds(project.id, [])).toEqual([])
    })
  })

  describe('findCategory', () => {
    test('returns the category of a status of the project', async () => {
      const { project } = seedProjects()
      const [done] = addStatuses(project.id, ['done'])

      const category = await service.findCategory(project.id, done?.id ?? '')

      expect(category).toBe(STATUS_CATEGORY.DONE)
    })

    test('returns null for a status of another project', async () => {
      const { project, otherProject } = seedProjects()
      const [foreign] = addStatuses(otherProject.id, ['done'])

      expect(await service.findCategory(project.id, foreign?.id ?? '')).toBeNull()
    })

    test('returns null for an unknown status', async () => {
      const { project } = seedProjects()

      expect(await service.findCategory(project.id, 'missing')).toBeNull()
    })
  })

  describe('findNewTaskStatus', () => {
    test('returns the first backlog or unstarted status by rank', async () => {
      const { project } = seedProjects()
      addStatus(project.id, 'a', { category: STATUS_CATEGORY.STARTED })
      const unstarted = addStatus(project.id, 'c', {
        category: STATUS_CATEGORY.UNSTARTED,
      })
      addStatus(project.id, 'd', { category: STATUS_CATEGORY.BACKLOG })

      const newTaskStatus = await service.findNewTaskStatus(project.id)

      expect(newTaskStatus).toEqual({
        statusId: unstarted.id,
        category: STATUS_CATEGORY.UNSTARTED,
      })
    })

    test('falls back to the first open status', async () => {
      const { project } = seedProjects()
      addStatus(project.id, 'a', { category: STATUS_CATEGORY.DONE })
      const started = addStatus(project.id, 'b', {
        category: STATUS_CATEGORY.STARTED,
      })

      const newTaskStatus = await service.findNewTaskStatus(project.id)

      expect(newTaskStatus).toEqual({
        statusId: started.id,
        category: STATUS_CATEGORY.STARTED,
      })
    })

    test('returns null when the project has only closed statuses', async () => {
      const { project, otherProject } = seedProjects()
      addStatuses(project.id, ['done', 'canceled'])
      addStatuses(otherProject.id, ['backlog'])

      expect(await service.findNewTaskStatus(project.id)).toBeNull()
    })
  })

  describe('createDefaults', () => {
    test('gives the project the English statuses in order for en', async () => {
      const { project } = seedProjects()

      await service.createDefaults(project.id, 'en')

      const statuses = listStatuses(project.id)

      expect(statuses.map(({ name, category }) => ({ name, category }))).toEqual([
        { name: 'Backlog', category: STATUS_CATEGORY.BACKLOG },
        { name: 'To do', category: STATUS_CATEGORY.UNSTARTED },
        { name: 'In progress', category: STATUS_CATEGORY.STARTED },
        { name: 'Review', category: STATUS_CATEGORY.STARTED },
        { name: 'Done', category: STATUS_CATEGORY.DONE },
        { name: 'Canceled', category: STATUS_CATEGORY.CANCELED },
      ])
      expect(new Set(statuses.map(({ rank }) => rank)).size).toBe(6)
    })

    test('gives the project the Ukrainian statuses in order for uk', async () => {
      const { project } = seedProjects()

      await service.createDefaults(project.id, 'uk')

      const statuses = listStatuses(project.id)

      expect(statuses.map(({ name, category }) => ({ name, category }))).toEqual([
        { name: 'Беклог', category: STATUS_CATEGORY.BACKLOG },
        { name: 'До виконання', category: STATUS_CATEGORY.UNSTARTED },
        { name: 'В роботі', category: STATUS_CATEGORY.STARTED },
        { name: 'На перевірці', category: STATUS_CATEGORY.STARTED },
        { name: 'Готово', category: STATUS_CATEGORY.DONE },
        { name: 'Скасовано', category: STATUS_CATEGORY.CANCELED },
      ])
      expect(new Set(statuses.map(({ rank }) => rank)).size).toBe(6)
    })
  })

  describe('copy', () => {
    test('copies the statuses of the source in its order with new ranks', async () => {
      const { project: source, otherProject: target } = seedProjects()
      addStatus(source.id, 'z', { name: 'Last', category: STATUS_CATEGORY.DONE })
      addStatus(source.id, 'a', {
        name: 'First',
        color: 'blue',
        category: STATUS_CATEGORY.UNSTARTED,
      })

      await service.copy(source.id, target.id)

      const copied = listStatuses(target.id)

      expect(
        copied.map(({ name, color, category }) => ({ name, color, category })),
      ).toEqual([
        { name: 'First', color: 'blue', category: STATUS_CATEGORY.UNSTARTED },
        { name: 'Last', color: 'gray', category: STATUS_CATEGORY.DONE },
      ])
      expect(listStatuses(source.id)).toHaveLength(2)
    })
  })
})
