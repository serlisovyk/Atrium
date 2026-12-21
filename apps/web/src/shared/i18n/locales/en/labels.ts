import type { LocaleShape } from '../../types'
import type { labels as ukLabels } from '../uk/labels'

export const labels = {
  title: 'Labels',
  loading: 'Loading the labels',
  loadError: 'Could not load the labels',
  archived: 'The project is archived: restore it to change the labels',
  empty: 'No labels yet',
  create: {
    label: 'Add a label',
    title: 'New label',
    submit: 'Add',
  },
  update: {
    title: 'Edit the label',
    submit: 'Save',
  },
  fields: {
    name: 'Name',
    color: 'Color',
  },
  delete: {
    title: 'Delete the label?',
    description: 'The label "{{name}}" will be deleted and taken off all tasks.',
    confirm: 'Delete',
  },
  actions: {
    edit: 'Edit the label {{name}}',
    remove: 'Delete the label {{name}}',
  },
} as const satisfies LocaleShape<typeof ukLabels>
