import type { LocaleShape } from '../../types'
import type { trash as ukTrash } from '../uk/trash'

export const trash = {
  title: 'Trash',
  label: 'Project trash',
  loading: 'Loading the trash',
  loadError: 'Could not load the trash',
  empty: {
    title: 'The trash is empty',
    description: 'Deleted tasks land here, and can be brought back.',
  },
  deleted: 'Deleted {{date}} by {{name}}',
  deletedByNobody: 'Deleted {{date}}',
  subtasks: 'Subtasks: {{count}}',
  purgeIn_one: 'Will be deleted in {{count}} day',
  purgeIn_few: 'Will be deleted in {{count}} days',
  purgeIn_many: 'Will be deleted in {{count}} days',
  purgeIn_other: 'Will be deleted in {{count}} days',
  purgeToday: 'Will be deleted today',
  restore: {
    label: 'Restore',
    named: 'Restore {{key}}',
    error: 'Could not restore the task',
    parentInTrash: 'Restore the parent task {{key}} first',
  },
  purge: {
    named: 'Delete {{key}} for good',
    title: 'Delete for good?',
    description: '{{key}} will be deleted for good. This cannot be undone.',
    withSubtasks:
      '{{key}} and its subtasks ({{count}}) will be deleted for good. This cannot be undone.',
    confirm: 'Delete for good',
    error: 'Could not delete the task',
  },
  clear: {
    label: 'Empty the trash',
    title: 'Empty the trash?',
    description:
      'Every task in the trash ({{count}}) and its subtasks will be deleted for good. This cannot be undone.',
    confirm: 'Empty',
    error: 'Could not empty the trash',
  },
} as const satisfies LocaleShape<typeof ukTrash>
