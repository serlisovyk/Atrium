import type { MyTask } from '@atrium/shared'
import { PROJECT, SECOND_PROJECT } from '@features/projects/testing'
import {
  BACKLOG_STATUS,
  DONE_STATUS,
  FOOTER_TASK,
  IDEA_TASK,
  IN_PROGRESS_STATUS,
  MENU_TASK,
  TODO_STATUS,
} from '@features/tasks/testing'

const WEB = { key: PROJECT.key, name: PROJECT.name }

const MOB = { key: SECOND_PROJECT.key, name: SECOND_PROJECT.name }

export const STARTED_MY_TASK: MyTask = {
  task: MENU_TASK,
  project: WEB,
  status: IN_PROGRESS_STATUS,
}

export const UNSTARTED_MY_TASK: MyTask = {
  task: FOOTER_TASK,
  project: WEB,
  status: TODO_STATUS,
}

export const OVERDUE_MY_TASK: MyTask = {
  task: {
    ...FOOTER_TASK,
    id: 'b0000000-0000-4000-8000-000000000011',
    number: 11,
    key: 'MOB-11',
    title: 'Ship the build',
    dueDate: '2020-01-15',
  },
  project: MOB,
  status: TODO_STATUS,
}

export const BACKLOG_MY_TASK: MyTask = {
  task: IDEA_TASK,
  project: WEB,
  status: BACKLOG_STATUS,
}

export const DONE_MY_TASK: MyTask = {
  task: {
    ...FOOTER_TASK,
    id: 'b0000000-0000-4000-8000-000000000012',
    number: 12,
    key: 'MOB-12',
    title: 'Sign the contract',
    statusId: DONE_STATUS.id,
    closedAt: '2026-12-10T10:00:00.000Z',
  },
  project: MOB,
  status: DONE_STATUS,
}

export const MY_TASKS: readonly MyTask[] = [
  STARTED_MY_TASK,
  OVERDUE_MY_TASK,
  UNSTARTED_MY_TASK,
  BACKLOG_MY_TASK,
  DONE_MY_TASK,
]
