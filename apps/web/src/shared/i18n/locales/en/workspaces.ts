import type { LocaleShape } from '../../types'
import type { workspaces as ukWorkspaces } from '../uk/workspaces'

export const workspaces = {
  icon: {
    removeDescription: 'The building icon comes back instead of the picture.',
  },
  lost: 'You are no longer in this workspace',
  switcher: {
    label: 'Workspaces',
    current: 'Workspaces: {{name}}',
    create: 'Create workspace',
  },
  summary: {
    role: 'Your role',
  },
  create: {
    title: 'Create your workspace',
    description:
      'A workspace is where your team keeps projects, tasks and documents.',
    accountLink: 'Account settings',
    submit: 'Create',
  },
  settings: {
    title: 'Settings',
  },
  update: {
    title: 'Name and address',
    submit: 'Save',
  },
  delete: {
    sectionTitle: 'Delete the workspace',
    hint: 'The workspace and all its data will be deleted for good.',
    label: 'Delete workspace',
    title: 'Delete the workspace?',
    description:
      'The workspace "{{name}}" and all its data will be deleted for good. To confirm, type its name.',
    submit: 'Delete',
  },
  fields: {
    name: 'Name',
    slug: 'Address',
    confirmName: 'Workspace name',
  },
} as const satisfies LocaleShape<typeof ukWorkspaces>
