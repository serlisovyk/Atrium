import type { LocaleShape } from '../../types'
import type { projects as ukProjects } from '../uk/projects'

export const projects = {
  icon: {
    removeDescription: 'The key of the project comes back instead of the picture.',
  },
  title: 'Projects',
  lost: 'You no longer have access to this project',
  presence: 'Now in the project: {{names}}',
  archive: 'Archive',
  back: 'All projects',
  loading: 'Loading projects',
  loadError: 'Could not load the projects',
  empty: {
    title: 'No projects yet',
    manager: 'Create the first project to keep its tasks.',
    member: 'Owners and admins create projects.',
  },
  create: {
    title: 'Create a project',
    submit: 'Create',
    keyHint: "Latin letters, at least {{min}}. It can't be changed later.",
    sameAsProject: 'Same as project {{project}}',
  },
  sample: {
    create: 'Create a sample project',
    exhausted:
      'All the sample keys are taken. Delete one of the samples and try again.',
    failed: 'Could not create the sample project. Try again.',
  },
  fields: {
    name: 'Name',
    key: 'Key',
    description: 'Description',
    confirmKey: 'Project key',
    copyStatusesFrom: 'Statuses and labels',
  },
  options: {
    defaultStatuses: 'Default',
    archived: 'archived',
  },
  statusesHint: {
    default: '{{statuses}}. No labels.',
    project: '{{statuses}}. Labels: {{count}}.',
    loading: 'Loading statuses and labels',
    loadError: 'Could not load the statuses and labels',
  },
  archivedBanner: 'Archived, read-only',
  descriptionButton: 'Project description',
  settings: {
    title: 'Project settings',
    menuLabel: 'Sections',
    sectionSelect: 'Section',
  },
  update: {
    title: 'General',
    submit: 'Save',
  },
  guests: {
    title: 'Access',
    loading: 'Loading the guests',
    loadError: 'Could not load the guests',
    empty: 'This project has no guests yet',
    remove: 'Remove',
    removeLabel: 'Remove the guest {{name}}',
    addTitle: 'Add a guest',
    add: 'Add',
    addLabel: 'Add the guest {{name}}',
    allAdded: 'Every guest of the workspace is already added',
    noWorkspaceGuests: 'The workspace has no guests.',
    inviteLink: 'Invite a guest on the members page',
  },
  sprintsSection: {
    title: 'Sprints',
    enable: 'Turn on sprints',
    disable: 'Turn off sprints',
    enableHint:
      'Sprints add a Backlog view: the tasks of the project are planned into sprints with the sum of their points.',
    disableHint:
      'Sprints are on. Turning them off hides the Backlog view; the sprints and their tasks are kept.',
  },
  archiveSection: {
    title: 'Danger zone',
    archive: 'Archive the project',
    archiveHint:
      'The project becomes read-only and leaves the sidebar. You can restore it.',
    restore: 'Restore the project',
    restoreHint: 'The project becomes active again and returns to the sidebar.',
  },
  delete: {
    hint: 'The project and all its tasks will be deleted for good.',
    label: 'Delete project',
    title: 'Delete the project?',
    description:
      'The project "{{name}}" and all its tasks will be deleted for good. To confirm, type its key.',
    submit: 'Delete',
  },
} as const satisfies LocaleShape<typeof ukProjects>
