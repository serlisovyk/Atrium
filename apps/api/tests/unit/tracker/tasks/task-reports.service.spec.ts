import { Test } from '@nestjs/testing'
import { beforeAll, beforeEach, describe, expect, test } from 'vitest'
import { TaskReportsService } from '@modules/tracker/tasks'
import { TaskReportsRepository } from '@modules/tracker/tasks/reports/task-reports.repository'
import { TasksRepository } from '@modules/tracker/tasks/tasks.repository'
import { PrismaService } from '@common/prisma'
import { PROJECT_KEY, TEAM_SLUG } from '@tests/support/constants'
import { fakePrisma, resetFakePrisma } from '@tests/support/fake-prisma'
import { addProject, addStatus } from '@tests/support/seed/projects'
import { addSprint } from '@tests/support/seed/sprints'
import { addTask } from '@tests/support/seed/tasks'
import { addUser } from '@tests/support/seed/users'
import { addWorkspace } from '@tests/support/seed/workspaces'

let service: TaskReportsService

beforeAll(async () => {
  const moduleRef = await Test.createTestingModule({
    providers: [
      TaskReportsService,
      TasksRepository,
      TaskReportsRepository,
      { provide: PrismaService, useValue: fakePrisma },
    ],
  }).compile()

  service = moduleRef.get(TaskReportsService)
})

beforeEach(() => resetFakePrisma())

function seedProjects() {
  const workspace = addWorkspace(TEAM_SLUG)
  const project = addProject(workspace.id, PROJECT_KEY)
  const otherProject = addProject(workspace.id, 'APP')
  const user = addUser('Owen')
  const status = addStatus(project.id, 'a')
  const doneStatus = addStatus(project.id, 'b', { category: 'done' })
  const otherStatus = addStatus(otherProject.id, 'a')

  return { project, otherProject, user, status, doneStatus, otherStatus }
}

describe('TaskReportsService', () => {
  describe('getCountByStatus', () => {
    test('counts the tasks of the project in each status, subtasks included', async () => {
      const { project, otherProject, user, status, doneStatus, otherStatus } =
        seedProjects()

      const parent = addTask(project, status.id, user.id)

      addTask(project, status.id, user.id, { parentId: parent.id })
      addTask(project, doneStatus.id, user.id)
      addTask(otherProject, otherStatus.id, user.id)

      const counts = await service.getCountByStatus(project.id)

      expect(counts).toHaveLength(2)
      expect(counts).toContainEqual({ statusId: status.id, count: 2 })
      expect(counts).toContainEqual({ statusId: doneStatus.id, count: 1 })
    })

    test('answers an empty list for a project without tasks', async () => {
      const { project } = seedProjects()

      expect(await service.getCountByStatus(project.id)).toEqual([])
    })
  })

  describe('getCountByPriority', () => {
    test('counts the tasks of the project with each priority', async () => {
      const { project, otherProject, user, status, otherStatus } = seedProjects()

      addTask(project, status.id, user.id, { priority: 'high' })
      addTask(project, status.id, user.id, { priority: 'high' })
      addTask(project, status.id, user.id)
      addTask(otherProject, otherStatus.id, user.id, { priority: 'urgent' })

      const counts = await service.getCountByPriority(project.id)

      expect(counts).toHaveLength(2)
      expect(counts).toContainEqual({ priority: 'high', count: 2 })
      expect(counts).toContainEqual({ priority: 'none', count: 1 })
    })
  })

  describe('getOverdueCount', () => {
    const TODAY = '2026-12-11'

    test('counts the open tasks due before today', async () => {
      const { project, user, status } = seedProjects()

      addTask(project, status.id, user.id, { dueDate: new Date('2026-12-10') })
      addTask(project, status.id, user.id, { dueDate: new Date('2026-11-01') })
      addTask(project, status.id, user.id, { dueDate: new Date(TODAY) })
      addTask(project, status.id, user.id, { dueDate: new Date('2026-12-12') })
      addTask(project, status.id, user.id)

      expect(await service.getOverdueCount(project.id, TODAY)).toBe(2)
    })

    test('leaves out a closed task and the tasks of another project', async () => {
      const { project, otherProject, user, status, otherStatus } = seedProjects()
      const dueDate = new Date('2026-12-01')

      addTask(project, status.id, user.id, { dueDate, closedAt: new Date() })
      addTask(otherProject, otherStatus.id, user.id, { dueDate })

      expect(await service.getOverdueCount(project.id, TODAY)).toBe(0)
    })
  })

  describe('getCountByAssignee', () => {
    const QUERY = {
      today: '2026-12-11',
      closedFrom: new Date('2026-12-07T00:00:00.000Z'),
      closedTo: new Date('2026-12-12T00:00:00.000Z'),
    }

    test('counts the open tasks of each assignee with the sum of their estimates', async () => {
      const { project, user, status } = seedProjects()
      const colleague = addUser('Ada')

      addTask(project, status.id, user.id, {
        assigneeId: user.id,
        estimateMinutes: 60,
      })
      addTask(project, status.id, user.id, {
        assigneeId: user.id,
        estimateMinutes: 30,
      })
      addTask(project, status.id, user.id, { assigneeId: user.id })
      addTask(project, status.id, user.id, { assigneeId: colleague.id })

      const loads = await service.getCountByAssignee(project.id, QUERY)

      expect(loads).toHaveLength(2)
      expect(loads).toContainEqual({
        assigneeId: user.id,
        openTasks: 3,
        openEstimateMinutes: 90,
        overdueTasks: 0,
        closedTasks: 0,
      })
      expect(loads).toContainEqual({
        assigneeId: colleague.id,
        openTasks: 1,
        openEstimateMinutes: 0,
        overdueTasks: 0,
        closedTasks: 0,
      })
    })

    test('answers the tasks without an assignee under a null key', async () => {
      const { project, user, status } = seedProjects()

      addTask(project, status.id, user.id, { estimateMinutes: 45 })

      const loads = await service.getCountByAssignee(project.id, QUERY)

      expect(loads).toEqual([
        {
          assigneeId: null,
          openTasks: 1,
          openEstimateMinutes: 45,
          overdueTasks: 0,
          closedTasks: 0,
        },
      ])
    })

    test('counts the open tasks due before today as overdue', async () => {
      const { project, user, status } = seedProjects()
      const assigneeId = user.id

      addTask(project, status.id, user.id, {
        assigneeId,
        dueDate: new Date('2026-12-10'),
      })
      addTask(project, status.id, user.id, {
        assigneeId,
        dueDate: new Date('2026-12-11'),
      })
      addTask(project, status.id, user.id, {
        assigneeId,
        dueDate: new Date('2026-12-01'),
        closedAt: new Date('2026-12-02T10:00:00.000Z'),
      })

      const [load] = await service.getCountByAssignee(project.id, QUERY)

      expect(load?.openTasks).toBe(2)
      expect(load?.overdueTasks).toBe(1)
    })

    test('counts the tasks closed inside the range, the end of it excluded', async () => {
      const { project, user, doneStatus } = seedProjects()
      const assigneeId = user.id

      for (const closedAt of [
        '2026-12-07T00:00:00.000Z',
        '2026-12-11T23:59:59.999Z',
        '2026-12-12T00:00:00.000Z',
        '2026-12-06T23:59:59.999Z',
      ]) {
        addTask(project, doneStatus.id, user.id, {
          assigneeId,
          closedAt: new Date(closedAt),
        })
      }

      const loads = await service.getCountByAssignee(project.id, QUERY)

      expect(loads).toEqual([
        {
          assigneeId: user.id,
          openTasks: 0,
          openEstimateMinutes: 0,
          overdueTasks: 0,
          closedTasks: 2,
        },
      ])
    })

    test('leaves out the tasks of another project', async () => {
      const { project, otherProject, user, otherStatus } = seedProjects()

      addTask(otherProject, otherStatus.id, user.id, { assigneeId: user.id })

      expect(await service.getCountByAssignee(project.id, QUERY)).toEqual([])
    })
  })

  describe('findSubtaskLinks', () => {
    test('returns the id and the parent of the subtasks of the parents asked', async () => {
      const workspace = addWorkspace(TEAM_SLUG)
      const project = addProject(workspace.id, PROJECT_KEY)
      const user = addUser('Owen')
      const status = addStatus(project.id, 'a').id
      const parent = addTask(project, status, user.id)
      const other = addTask(project, status, user.id)
      const subtask = addTask(project, status, user.id, { parentId: parent.id })

      addTask(project, status, user.id, { parentId: other.id })

      expect(await service.findSubtaskLinks([parent.id])).toEqual([
        { id: subtask.id, parentId: parent.id },
      ])
    })
  })

  describe('findSprintReportTasks', () => {
    test('returns the top-level tasks in the sprint now or listed, with what the report shows', async () => {
      const workspace = addWorkspace(TEAM_SLUG)
      const project = addProject(workspace.id, PROJECT_KEY)
      const user = addUser('Owen')
      const status = addStatus(project.id, 'a').id
      const sprint = addSprint(project)
      const inSprint = addTask(project, status, user.id, {
        sprintId: sprint.id,
        estimateMinutes: 60,
      })
      const left = addTask(project, status, user.id)

      addTask(project, status, user.id)
      addTask(project, status, user.id, {
        sprintId: sprint.id,
        parentId: inSprint.id,
      })

      const rows = await service.findSprintReportTasks(project.id, sprint.id, [
        left.id,
      ])

      expect(rows.toSorted((first, second) => first.number - second.number)).toEqual(
        [
          {
            id: inSprint.id,
            number: inSprint.number,
            title: inSprint.title,
            estimateMinutes: 60,
            parentId: null,
            sprintId: sprint.id,
          },
          {
            id: left.id,
            number: left.number,
            title: left.title,
            estimateMinutes: null,
            parentId: null,
            sprintId: null,
          },
        ],
      )
    })
  })

  describe('findReportTasks', () => {
    test('returns the tasks asked and the parents of the subtasks among them', async () => {
      const workspace = addWorkspace(TEAM_SLUG)
      const project = addProject(workspace.id, PROJECT_KEY)
      const user = addUser('Owen')
      const status = addStatus(project.id, 'a').id
      const parent = addTask(project, status, user.id)
      const subtask = addTask(project, status, user.id, { parentId: parent.id })
      const single = addTask(project, status, user.id)

      addTask(project, status, user.id)

      const rows = await service.findReportTasks(project.id, [subtask.id, single.id])

      expect(rows.map(({ id }) => id).toSorted()).toEqual(
        [parent.id, subtask.id, single.id].toSorted(),
      )
    })

    test('returns a parent once and skips the tasks of another project', async () => {
      const workspace = addWorkspace(TEAM_SLUG)
      const project = addProject(workspace.id, PROJECT_KEY)
      const other = addProject(workspace.id, 'OTH')
      const user = addUser('Owen')
      const parent = addTask(project, addStatus(project.id, 'a').id, user.id)
      const foreign = addTask(other, addStatus(other.id, 'a').id, user.id)

      const rows = await service.findReportTasks(project.id, [parent.id, foreign.id])

      expect(rows.map(({ id }) => id)).toEqual([parent.id])
    })

    test('answers an empty list for no tasks without asking the database', async () => {
      const workspace = addWorkspace(TEAM_SLUG)
      const project = addProject(workspace.id, PROJECT_KEY)

      expect(await service.findReportTasks(project.id, [])).toEqual([])
      expect(fakePrisma.task.findMany).not.toHaveBeenCalled()
    })
  })
})
