import type { LocaleShape } from '../../types'
import type { myTasks as ukMyTasks } from '../uk/my-tasks'

export const myTasks = {
  title: 'My tasks',
  groups: {
    started: 'In progress',
    unstarted: 'Not started',
    backlog: 'Backlog',
    closed: 'Recently completed',
  },
  empty: {
    title: 'You have no tasks',
    description: 'Tasks assigned to you will appear here.',
    action: 'Go to projects',
  },
  view: {
    label: 'Task view',
  },
  board: {
    columns: {
      backlog: 'Backlog',
      unstarted: 'Not started',
      started: 'In progress',
      closed: 'Done',
    },
    noStatus: 'The project has no status for this column',
  },
} as const satisfies LocaleShape<typeof ukMyTasks>
