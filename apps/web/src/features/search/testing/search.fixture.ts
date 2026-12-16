import type { SearchProject, SearchResponse, SearchTask } from '@atrium/shared'
import { TODO_STATUS } from '@features/tasks/testing'

export const SEARCH_TITLE_TASK: SearchTask = {
  id: 'c0000000-0000-4000-8000-000000000001',
  number: 1,
  key: 'WEB-1',
  title: 'Draw the footer',
  status: TODO_STATUS,
  project: { key: 'WEB', name: 'Website' },
  isArchived: false,
  fragment: [
    { text: 'Draw the ', isMatch: false },
    { text: 'footer', isMatch: true },
  ],
}

export const SEARCH_DESCRIPTION_TASK: SearchTask = {
  id: 'c0000000-0000-4000-8000-000000000002',
  number: 2,
  key: 'WEB-2',
  title: 'Fix the menu',
  status: TODO_STATUS,
  project: { key: 'WEB', name: 'Website' },
  isArchived: false,
  fragment: [
    { text: 'The menu covers the ', isMatch: false },
    { text: 'footer', isMatch: true },
    { text: ' on phones', isMatch: false },
  ],
}

export const SEARCH_ARCHIVED_TASK: SearchTask = {
  id: 'c0000000-0000-4000-8000-000000000003',
  number: 7,
  key: 'OLD-7',
  title: 'Old footer',
  status: TODO_STATUS,
  project: { key: 'OLD', name: 'Archive site' },
  isArchived: true,
  fragment: [
    { text: 'Old ', isMatch: false },
    { text: 'footer', isMatch: true },
  ],
}

export const SEARCH_PROJECT: SearchProject = {
  id: 'd0000000-0000-4000-8000-000000000001',
  key: 'FOO',
  name: 'Footer redesign',
  isArchived: false,
}

export const SEARCH_RESPONSE: SearchResponse = {
  tasks: [SEARCH_TITLE_TASK, SEARCH_DESCRIPTION_TASK, SEARCH_ARCHIVED_TASK],
  projects: [SEARCH_PROJECT],
}

export const EMPTY_SEARCH_RESPONSE: SearchResponse = { tasks: [], projects: [] }
