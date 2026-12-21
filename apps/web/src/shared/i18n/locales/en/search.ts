import type { LocaleShape } from '../../types'
import type { search as ukSearch } from '../uk/search'

export const search = {
  title: 'Search',
  label: 'What to find',
  placeholder: 'A title, a task key or a word of the description',
  results: 'Search results',
  open: 'Search',
  groups: {
    recent: 'Recent',
    tasks: 'Tasks',
    projects: 'Projects',
    comments: 'Comments',
    commands: 'Commands',
    workspaces: 'Workspaces',
  },
  step: {
    project: 'Pick a project',
    workspace: 'Pick a workspace',
  },
  short: 'Type at least 2 characters',
  none: 'Nothing here yet',
  loading: 'Searching…',
  empty: 'Nothing found for “{{searchTerm}}”',
  error: 'Could not search',
  retry: 'Try again',
  archived: 'Archive',
} as const satisfies LocaleShape<typeof ukSearch>
