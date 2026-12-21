import type { LocaleShape } from '../../types'
import type { saved as ukSaved } from '../uk/saved'

export const saved = {
  title: 'Saved',
  loading: 'Loading saved items',
  loadError: 'Could not load saved items',
  save: 'Save',
  remove: 'Remove from saved',
  named: '{{action}}: {{name}}',
  context: '{{project}} · {{workspace}}',
  groups: {
    tasks: 'Tasks',
    projects: 'Projects',
  },
  empty: {
    title: 'Nothing saved yet',
    description: 'Star a task or a project and it will show up here',
  },
  saveError: 'Could not save',
  removeError: 'Could not remove from saved',
} as const satisfies LocaleShape<typeof ukSaved>
