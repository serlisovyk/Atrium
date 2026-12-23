import type { LocaleShape } from '../../types'
import type {
  common as ukCommon,
  markdown as ukMarkdown,
  invalidLink as ukInvalidLink,
  notFound as ukNotFound,
  errorPage as ukErrorPage,
} from '../uk/common'

export const common = {
  deletedUser: 'Deleted user',
  cancel: 'Cancel',
  draftRestored: 'Draft restored',
  retry: 'Try again',
  showMore: 'Show more',
  dateRange: '{{start}} – {{end}}',
  filters: {
    search: 'Search',
    button: 'Filters',
    active: 'Active filters',
    chip: '{{label}}: {{text}}',
    removeFilter: 'Remove filter: {{label}}',
    empty: 'Nothing found',
    remove: 'Remove: {{name}}',
    reset: 'Reset filters',
    notFound: {
      title: 'Nothing found',
      description: 'Change or reset the filters',
    },
  },
  pager: {
    label: 'Pages',
    previous: 'Previous',
    next: 'Next',
    status: 'Page {{page}} of {{total}}',
  },
} as const satisfies LocaleShape<typeof ukCommon>

export const markdown = {
  unknownMention: 'unknown',
  picture: {
    loading: 'Loading the picture',
    unavailable: 'Picture unavailable',
  },
} as const satisfies LocaleShape<typeof ukMarkdown>

export const invalidLink = {
  title: 'This link is not valid',
  text: 'It has expired, has been used or contains a mistake. Ask for a new one.',
} as const satisfies LocaleShape<typeof ukInvalidLink>

export const notFound = {
  title: 'Page not found',
  home: 'Go home',
} as const satisfies LocaleShape<typeof ukNotFound>

export const errorPage = {
  title: 'Something went wrong',
  text: 'The page could not be shown. Try again or go to the home page.',
  retry: 'Try again',
  home: 'Go home',
} as const satisfies LocaleShape<typeof ukErrorPage>
