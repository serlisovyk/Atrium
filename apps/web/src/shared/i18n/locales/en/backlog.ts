import type { LocaleShape } from '../../types'
import type { backlog as ukBacklog } from '../uk/backlog'

export const backlog = {
  label: 'Project backlog',
  title: 'Backlog',
  active: 'Active',
  tasks: 'Tasks: {{value}}',
  points: 'Points: {{value}}',
  emptySprint: 'No tasks in this sprint yet',
  emptyBacklog: 'The backlog is empty',
  move: 'Move {{key}} to…',
  moveFailed: 'Could not move the task',
  loadError: 'Could not load the sprints',
} as const satisfies LocaleShape<typeof ukBacklog>
