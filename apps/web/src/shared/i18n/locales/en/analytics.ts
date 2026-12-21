import type { LocaleShape } from '../../types'
import type { analytics as ukAnalytics } from '../uk/analytics'

export const analytics = {
  title: 'Analytics',
  label: 'Project analytics',
  loading: 'Loading analytics',
  loadError: 'Could not load the analytics',
  period: {
    label: 'Period',
    option_one: '{{count}} week',
    option_few: '{{count}} weeks',
    option_many: '{{count}} weeks',
    option_other: '{{count}} weeks',
  },
  empty: {
    title: 'No tasks yet',
    description: 'Add tasks and the analytics of the project will show up here',
  },
  cards: {
    label: 'Project figures',
    none: '—',
    open: 'Open tasks',
    overdue: 'Overdue',
    completedThisWeek: 'Completed this week',
    cycleTime: 'Average cycle time',
    cycleNote: 'Median {{median}}, tasks: {{count}}',
    noCycle: 'No completed task with a cycle yet',
    spent: 'Logged time',
    spentNote: 'For the chosen period',
  },
  distribution: {
    status: 'Tasks by status',
    priority: 'Tasks by priority',
  },
  throughput: {
    title: 'Tasks completed by week',
    series: 'Completed',
    xAxis: 'Week (Monday)',
    yAxis: 'Tasks',
  },
  workload: {
    title: 'Workload by person',
    loading: 'Loading the workload',
    loadError: 'Could not load the workload',
    person: 'Member',
    open: 'Open',
    estimate: 'Open estimate',
    overdue: 'Overdue',
    closed: 'Closed in the period',
    logged: 'Logged time',
    unassigned: 'Unassigned',
    removed: 'Deleted account',
  },
} as const satisfies LocaleShape<typeof ukAnalytics>
