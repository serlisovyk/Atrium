import type { LocaleShape } from '../../types'
import type { forms as ukForms } from '../uk/forms'

export const forms = {
  pending: 'Please wait',
  showPassword: 'Show',
  hidePassword: 'Hide',
  markdown: {
    mode: 'Text mode',
    edit: 'Edit',
    preview: 'Preview',
    mentions: 'Project members',
  },
  date: {
    empty: 'Not set',
    today: 'Today',
    tomorrow: 'Tomorrow',
    nextMonday: 'Next Monday',
    inOneWeek: 'In a week',
    clear: 'Clear',
    previousMonth: 'Previous month',
    nextMonth: 'Next month',
  },
  multiSelect: {
    empty: 'Nothing found',
    remove: 'Remove {{name}}',
    limit: 'At most {{max}}',
  },
} as const satisfies LocaleShape<typeof ukForms>
