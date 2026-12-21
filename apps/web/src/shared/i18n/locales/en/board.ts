import type { LocaleShape } from '../../types'
import type { board as ukBoard } from '../uk/board'

export const board = {
  label: 'Task board',
  add: 'Add a task: {{status}}',
  fromTemplate: 'From a template…',
  empty: 'No tasks',
  moveError: 'Could not move the task. {{reason}}',
  moveColumnError: 'Could not move the column. {{reason}}',
  sprint: {
    scope: 'Board scope',
    current: 'Sprint {{number}}',
    all: 'Whole project',
    points: '{{done}} / {{total}} points',
    active: 'Active',
    daysLeft_one: '{{count}} day left',
    daysLeft_few: '{{count}} days left',
    daysLeft_many: '{{count}} days left',
    daysLeft_other: '{{count}} days left',
    lastDay: 'last day',
    overdue: 'overdue by {{count}} d.',
    none: 'There is no active sprint. Start one in the backlog',
    toBacklog: 'To the backlog',
    loadError: 'Could not load the sprint',
  },
  drag: {
    instructions:
      'To pick it up, press space. Arrows move it, space drops it, Escape cancels.',
    pickedUp: 'Picked up "{{title}}".',
    over: '"{{title}}" is over "{{target}}".',
    dropped:
      '"{{title}}" dropped: column "{{status}}", position {{position}} of {{total}}.',
    droppedColumn: 'Column "{{title}}" dropped: position {{position}} of {{total}}.',
    cancelled: 'Moving "{{title}}" cancelled.',
  },
  card: {
    subtask: 'Subtask',
    subtaskOf: 'Subtask of {{key}}',
    progress: '{{done}}/{{total}}',
    overdue: 'overdue',
    points: 'Points:',
    labels: 'Labels',
    moreLabels: '+{{count}}',
  },
} as const satisfies LocaleShape<typeof ukBoard>
