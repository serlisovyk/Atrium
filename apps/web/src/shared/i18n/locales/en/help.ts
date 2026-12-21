import type { LocaleShape } from '../../types'
import type { help as ukHelp } from '../uk/help'

export const help = {
  link: 'Help',
  intro:
    'How to work with Atrium: from the first project to the keyboard shortcuts.',
  startHere: 'Start here',
  allSections: 'All sections',
  signIn: 'Sign in',
  toApp: 'Back to the app',
  search: {
    label: 'Search the help',
    empty: 'Nothing found',
  },
  nav: {
    home: 'Home',
  },
  sections: {
    start: 'Getting started',
    workspaces: 'Workspaces and roles',
    projects: 'Projects and statuses',
    board: 'Board',
    tasks: 'Tasks',
    saved: 'Saved',
    shortcuts: 'Keyboard shortcuts',
    accessibility: 'Accessibility',
  },
  cards: {
    start: 'Signing up, the first workspace and an invitation link',
    workspaces: 'Owner, admin, member and guest: who may do what',
    projects: 'The project key, statuses, labels, the archive and project guests',
    board: 'Columns and moving cards by mouse, finger and keyboard',
    tasks: 'Task fields, the estimate, subtasks, comments and the activity',
    saved: 'The star, the Saved page and Favourites in the sidebar',
    shortcuts: 'Every keyboard shortcut of the app',
    accessibility: 'What the app already does for accessibility',
  },
  startCards: {
    project: 'How do I create a project?',
    invite: 'How do I invite people?',
    guest: 'How does a guest differ from a member?',
    keyboard: 'How do I move a card from the keyboard?',
  },
  topics: {
    statuses: 'What are statuses?',
    labels: 'What are labels?',
    guests: 'What are guests?',
    roles: 'What are roles?',
    board: 'What is the board?',
  },
} as const satisfies LocaleShape<typeof ukHelp>
