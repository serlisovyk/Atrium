import type { LocaleShape } from '../../types'
import type { timeReport as ukTimeReport } from '../uk/time-report'

export const timeReport = {
  label: 'Time report',
  loading: 'Loading the time report',
  loadError: 'Could not load the time report',
  filters: {
    sprint: 'Sprint',
    noSprint: 'No sprint (period)',
    activeSprint: '{{name}} · active',
    completedSprint: '{{name}} · completed',
    from: 'From',
    to: 'To',
  },
  people: {
    title: 'Time by person',
    person: 'Member',
    spent: 'Spent',
    tasks: 'Tasks',
    team: 'Team',
    removed: 'Deleted account',
  },
  tasks: {
    title: 'Time by task',
    task: 'Task',
    estimate: 'Estimate',
    spent: 'Spent',
    difference: 'Difference',
    total: 'Total',
    noEstimate: 'No estimate',
    overrun: 'Over the estimate',
  },
  empty: {
    title: 'Nobody has logged time yet',
  },
} as const satisfies LocaleShape<typeof ukTimeReport>
