import type { LocaleShape } from '../../types'
import type { statuses as ukStatuses } from '../uk/statuses'

export const statuses = {
  title: 'Statuses',
  loading: 'Loading the statuses',
  loadError: 'Could not load the statuses',
  archived: 'The project is archived: restore it to change the statuses',
  create: {
    label: 'Add a status',
    title: 'New status',
    submit: 'Add',
  },
  update: {
    title: 'Edit the status',
    submit: 'Save',
  },
  fields: {
    name: 'Name',
    color: 'Color',
    category: 'Category',
    moveTo: 'Move the tasks to',
  },
  delete: {
    title: 'Delete the status?',
    withTasks: 'Tasks in the status: {{count}}. Choose where to move them.',
    withoutTasks: 'The status "{{name}}" will be deleted.',
    loading: 'Loading the tasks',
    loadError: 'Could not load the tasks of the project',
    submit: 'Delete',
  },
  actions: {
    moveUp: 'Move the status {{name}} up',
    moveDown: 'Move the status {{name}} down',
    edit: 'Edit the status {{name}}',
    remove: 'Delete the status {{name}}',
  },
  options: {
    category: {
      backlog: 'Backlog',
      unstarted: 'Not started',
      started: 'In progress',
      done: 'Done',
      canceled: 'Canceled',
    },
    color: {
      gray: 'Gray',
      blue: 'Blue',
      green: 'Green',
      yellow: 'Yellow',
      orange: 'Orange',
      red: 'Red',
      purple: 'Purple',
      pink: 'Pink',
    },
  },
} as const satisfies LocaleShape<typeof ukStatuses>
