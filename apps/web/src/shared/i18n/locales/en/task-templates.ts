import type { LocaleShape } from '../../types'
import type { taskTemplates as ukTaskTemplates } from '../uk/task-templates'

export const taskTemplates = {
  title: 'Templates',
  loading: 'Loading the templates',
  loadError: 'Could not load the templates',
  empty: 'No templates yet',
  archived: 'The project is archived: restore it to change the templates',
  fields: {
    name: 'Name',
    titlePrefix: 'Start of the title',
  },
  actions: {
    edit: 'Edit the template {{name}}',
    remove: 'Delete the template {{name}}',
  },
  create: {
    label: 'Add a template',
    title: 'New template',
    submit: 'Add',
  },
  update: {
    title: 'Edit the template',
    submit: 'Save',
  },
  delete: {
    title: 'Delete the template?',
    description:
      'The template “{{name}}” will be deleted. Tasks made from it will not change.',
    confirm: 'Delete',
  },
} as const satisfies LocaleShape<typeof ukTaskTemplates>
