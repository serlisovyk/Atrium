import { EventEmitter2 } from '@nestjs/event-emitter'
import { Test } from '@nestjs/testing'
import { beforeAll, beforeEach, describe, expect, test } from 'vitest'
import { LabelsService } from '@modules/tracker/labels'
import { LabelsRepository } from '@modules/tracker/labels/labels.repository'
import { ProjectAccessService } from '@modules/tracker/projects/access'
import { PrismaService } from '@common/prisma'
import { PROJECT_KEY, TEAM_SLUG } from '@tests/support/constants'
import { db, fakePrisma, resetFakePrisma } from '@tests/support/fake-prisma'
import { addLabel, addProject } from '@tests/support/seed/projects'
import { addTask, addTaskLabel } from '@tests/support/seed/tasks'
import { addWorkspace } from '@tests/support/seed/workspaces'

let service: LabelsService

beforeAll(async () => {
  const moduleRef = await Test.createTestingModule({
    providers: [
      LabelsService,
      LabelsRepository,
      { provide: PrismaService, useValue: fakePrisma },
      { provide: ProjectAccessService, useValue: {} },
      { provide: EventEmitter2, useValue: {} },
    ],
  }).compile()

  service = moduleRef.get(LabelsService)
})

beforeEach(() => resetFakePrisma())

function seedProjects() {
  const workspace = addWorkspace(TEAM_SLUG)

  const project = addProject(workspace.id, PROJECT_KEY)

  const otherProject = addProject(workspace.id, 'APP')

  return { project, otherProject }
}

function labelIdsOf(taskId: string) {
  return db.taskLabels
    .filter((taskLabel) => taskLabel.taskId === taskId)
    .map(({ labelId }) => labelId)
}

describe('LabelsService', () => {
  describe('findByIds', () => {
    test('returns only the asked labels of the project', async () => {
      const { project, otherProject } = seedProjects()
      const bug = addLabel(project.id, 'Bug', { color: 'red' })
      addLabel(project.id, 'Docs')
      const foreign = addLabel(otherProject.id, 'Bug')

      const labels = await service.findByIds(project.id, [bug.id, foreign.id])

      expect(labels).toEqual([{ id: bug.id, name: 'Bug', color: 'red' }])
    })
  })

  describe('areInProject', () => {
    test('is true when every label belongs to the project', async () => {
      const { project } = seedProjects()
      const bug = addLabel(project.id, 'Bug')
      const docs = addLabel(project.id, 'Docs')

      expect(await service.areInProject(project.id, [bug.id, docs.id])).toBe(true)
    })

    test('is false when a label belongs to another project', async () => {
      const { project, otherProject } = seedProjects()
      const bug = addLabel(project.id, 'Bug')
      const foreign = addLabel(otherProject.id, 'Docs')

      expect(await service.areInProject(project.id, [bug.id, foreign.id])).toBe(
        false,
      )
    })

    test('is false for an unknown label', async () => {
      const { project } = seedProjects()

      expect(await service.areInProject(project.id, ['missing'])).toBe(false)
    })

    test('is true for no labels', async () => {
      const { project } = seedProjects()

      expect(await service.areInProject(project.id, [])).toBe(true)
    })
  })

  describe('replaceTaskLabels', () => {
    test('replaces the labels of the task as a whole', async () => {
      const { project } = seedProjects()
      const bug = addLabel(project.id, 'Bug')
      const docs = addLabel(project.id, 'Docs')
      const ui = addLabel(project.id, 'UI')
      const task = addTask(project, '', '')
      const otherTask = addTask(project, '', '')
      addTaskLabel(task.id, bug.id)
      addTaskLabel(task.id, docs.id)
      addTaskLabel(otherTask.id, bug.id)

      await service.replaceTaskLabels(task.id, [docs.id, ui.id])

      expect(labelIdsOf(task.id).toSorted()).toEqual([docs.id, ui.id].toSorted())
      expect(labelIdsOf(otherTask.id)).toEqual([bug.id])
    })

    test('clears the labels for an empty list', async () => {
      const { project } = seedProjects()
      const bug = addLabel(project.id, 'Bug')
      const task = addTask(project, '', '')
      addTaskLabel(task.id, bug.id)

      await service.replaceTaskLabels(task.id, [])

      expect(labelIdsOf(task.id)).toEqual([])
    })
  })

  describe('copy', () => {
    test('copies the labels of the source to the project', async () => {
      const { project: source, otherProject: target } = seedProjects()
      addLabel(source.id, 'Bug', { color: 'red' })
      addLabel(source.id, 'Docs')

      await service.copy(source.id, target.id)

      const copied = db.labels
        .filter(({ projectId }) => projectId === target.id)
        .map(({ name, nameKey, color }) => ({ name, nameKey, color }))

      expect(copied).toEqual([
        { name: 'Bug', nameKey: 'bug', color: 'red' },
        { name: 'Docs', nameKey: 'docs', color: 'gray' },
      ])
      expect(
        db.labels.filter(({ projectId }) => projectId === source.id),
      ).toHaveLength(2)
    })
  })
})
