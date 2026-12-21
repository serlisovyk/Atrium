import type { LocaleShape } from '../../types'
import type { sprints as ukSprints } from '../uk/sprints'

export const sprints = {
  create: {
    label: 'Create sprint',
    title: 'New sprint',
    submit: 'Create',
  },
  update: {
    title: 'Edit sprint',
    submit: 'Save',
  },
  start: {
    label: 'Start sprint',
    title: 'Start sprint',
    submit: 'Start',
    blocked: 'Complete the active sprint first',
  },
  complete: {
    label: 'Complete sprint',
    title: 'Complete sprint',
    submit: 'Complete',
    open: 'Unfinished tasks: {{value}}',
    allDone: 'All tasks are done',
  },
  fields: {
    name: 'Name',
    goal: 'Goal',
    startDate: 'Start',
    endDate: 'End',
    moveTo: 'Move them to',
  },
  delete: {
    title: 'Delete the sprint?',
    description:
      'The sprint "{{name}}" will be deleted and its tasks go back to the backlog.',
    confirm: 'Delete',
  },
  options: {
    backlog: 'Backlog',
  },
  actions: {
    start: 'Start sprint {{name}}',
    complete: 'Complete sprint {{name}}',
    edit: 'Edit sprint {{name}}',
    remove: 'Delete sprint {{name}}',
  },
  velocity: {
    title: 'Velocity',
    loading: 'Loading the velocity',
    loadError: 'Could not load the velocity',
    empty: 'No completed sprints yet',
    label: 'Velocity by sprint',
    xAxis: 'Sprint',
    yAxis: 'Points',
    atStart: 'At start',
    completed: 'Completed',
    average: 'Average of the last {{count}}',
  },
  burndown: {
    title: 'Burndown',
    titleOf: 'Burndown: {{name}}',
    loading: 'Loading the burndown',
    loadError: 'Could not load the burndown',
    empty: 'The sprint has no days yet',
    label: 'Burndown of {{name}}',
    xAxis: 'Day',
    yAxis: 'Points',
    remaining: 'Remaining',
    scope: 'Scope',
    ideal: 'Ideal line',
    today: 'Today',
  },
} as const satisfies LocaleShape<typeof ukSprints>
