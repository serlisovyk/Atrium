import type { LocaleShape } from '../../types'
import type { taskList as ukTaskList } from '../uk/task-list'

export const taskList = {
  label: 'Task list',
  tasks: 'Project tasks',
  found: 'Tasks found: {{total}}',
  subtaskOf: 'Subtask of {{key}}',
  overdue: 'overdue',
  points: 'Points:',
  columns: {
    key: 'Key',
  },
  filters: {
    me: 'Me',
    deadline: {
      overdue: 'Overdue',
      thisWeek: 'This week',
      none: 'No due date',
    },
    sprint: {
      none: 'Backlog',
      active: 'Active sprint',
    },
  },
  sort: {
    field: 'Sort by',
    direction: 'Direction',
    default: 'Default',
    asc: 'Ascending',
    desc: 'Descending',
  },
  empty: {
    title: 'This project has no tasks yet',
  },
  view: {
    label: 'Project view',
    board: 'Board',
    list: 'List',
    backlog: 'Backlog',
    time: 'Time',
  },
} as const satisfies LocaleShape<typeof ukTaskList>
