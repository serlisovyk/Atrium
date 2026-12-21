import { randomUUID } from 'node:crypto'
import { WORKSPACE_ROLE } from '@atrium/shared'
import type { TaskTimer, TimeEntry } from '@common/prisma/generated/client'
import { db } from '@tests/support/fake-prisma'
import { addStatuses } from './projects'
import { seedSprintProject } from './sprints'
import { addTask } from './tasks'

export function addTimeEntry(
  taskId: string,
  authorId: string,
  changes: Partial<TimeEntry> = {},
) {
  const entry: TimeEntry = {
    id: randomUUID(),
    taskId,
    authorId,
    date: new Date('2026-12-11'),
    minutes: 30,
    note: '',
    createdAt: new Date(),
    updatedAt: new Date(),
    ...changes,
  }

  db.timeEntries.push(entry)

  return entry
}

export function addTaskTimer(
  taskId: string,
  userId: string,
  changes: Partial<TaskTimer> = {},
) {
  const timer: TaskTimer = {
    id: randomUUID(),
    userId,
    taskId,
    date: new Date('2026-12-11'),
    startedAt: new Date('2026-12-11T10:00:00.000Z'),
    ...changes,
  }

  db.taskTimers.push(timer)

  return timer
}

export function seedReportProject(isSprintsEnabled = true) {
  const sprintProject = seedSprintProject(isSprintsEnabled)

  const [status] = addStatuses(sprintProject.project.id, ['started'])

  const statusId = status?.id ?? ''

  const owner = sprintProject.users[WORKSPACE_ROLE.OWNER].id

  function addReportTask(changes: Parameters<typeof addTask>[3] = {}) {
    return addTask(sprintProject.project, statusId, owner, changes)
  }

  return { ...sprintProject, addReportTask }
}
