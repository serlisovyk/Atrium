import type { LocaleShape } from '../../types'
import type { invites as ukInvites } from '../uk/invites'

export const invites = {
  title: 'Active invites',
  loading: 'Loading',
  loadError: 'Could not load the invites',
  empty: 'There are no active invites',
  actionError: 'Could not do that. Try again',
  item: {
    expires: 'Valid until {{date}}',
    uses: 'Uses: {{count}} of {{max}}',
    usesUnlimited: 'Uses: {{count}} (unlimited)',
    author: 'Created by {{name}}',
  },
  revoke: {
    label: 'Revoke: {{role}}',
    title: 'Revoke the invite?',
    description:
      'The link will stop working: nobody can join the workspace with it anymore.',
    confirm: 'Revoke',
  },
  open: 'Invite',
  overview: {
    title: 'Invites',
    active: 'Active links: {{count}}',
    manage: 'Manage invites',
  },
  dialog: {
    title: 'Invite to the workspace',
  },
  create: {
    submit: 'Create',
  },
  link: {
    label: 'Link',
    hint: 'The link is shown only once. Copy it now.',
    copy: 'Copy',
    copied: 'Copied',
    copyError: 'Could not copy. Select the link by hand',
    done: 'Done',
  },
  fields: {
    role: 'Role',
    expiresInDays: 'Valid for',
    maxUses: 'Uses',
  },
  options: {
    expiresInDays: {
      '1': '1 day',
      '7': '7 days',
      '30': '30 days',
    },
    maxUses: {
      single: 'Single use',
      unlimited: 'Unlimited',
    },
  },
} as const satisfies LocaleShape<typeof ukInvites>
