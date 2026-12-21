import type { LocaleShape } from '../../types'
import type { members as ukMembers } from '../uk/members'

export const members = {
  title: 'Members',
  loading: 'Loading',
  loadError: 'Could not load the members',
  all: 'All members',
  total: 'Members: {{count}}',
  empty: 'There are no members',
  actionError: 'Could not do that. Try again',
  changeRole: 'Change role: {{name}}',
  remove: {
    label: 'Remove: {{name}}',
    title: 'Remove the member?',
    description: '{{name}} will lose access to the workspace.',
    confirm: 'Remove',
  },
  transfer: {
    sectionTitle: 'Ownership transfer',
    hint: 'The new owner runs the workspace and you become an admin.',
    label: 'Transfer ownership',
    title: 'Who gets the ownership?',
    legend: 'New owner',
    empty: 'There is nobody to choose',
    submit: 'Transfer',
  },
  leave: {
    label: 'Leave the workspace',
    title: 'Leave the workspace?',
    description: 'You will lose access to the workspace "{{name}}".',
    confirm: 'Leave',
  },
} as const satisfies LocaleShape<typeof ukMembers>
