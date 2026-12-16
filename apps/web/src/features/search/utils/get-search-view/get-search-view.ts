import { SEARCH_QUERY_MIN_LENGTH } from '@atrium/shared'
import type { SearchView, SearchViewInput } from '../../types'
import { toRecentGroups } from '../to-recent-groups'
import { toSearchGroups } from '../to-search-groups'

const START_VIEW: SearchView = { state: 'start', groups: [] }

const SHORT_VIEW: SearchView = { state: 'short', groups: [] }

const LOADING_VIEW: SearchView = { state: 'loading', groups: [] }

const ERROR_VIEW: SearchView = { state: 'error', groups: [] }

const EMPTY_VIEW: SearchView = { state: 'empty', groups: [] }

export function getSearchView(input: SearchViewInput): SearchView {
  const { slug, searchTerm, response, isError, recentTasks } = input

  if (searchTerm === '') {
    const groups = toRecentGroups(slug, recentTasks)

    if (groups.length === 0) return START_VIEW

    return { state: 'list', groups }
  }

  if (searchTerm.length < SEARCH_QUERY_MIN_LENGTH) return SHORT_VIEW

  if (response) {
    const groups = toSearchGroups(response)

    if (groups.length === 0) return EMPTY_VIEW

    return { state: 'list', groups }
  }

  if (isError) return ERROR_VIEW

  return LOADING_VIEW
}
