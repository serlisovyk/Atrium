import { SEARCH_QUERY_MIN_LENGTH } from '@atrium/shared'
import type { SearchView, SearchViewInput } from '../../types'
import { toCommandGroups } from '../to-command-groups'
import { toRecentGroups } from '../to-recent-groups'
import { toSearchGroups } from '../to-search-groups'

const SHORT_VIEW: SearchView = { state: 'short', groups: [] }

const EMPTY_VIEW: SearchView = { state: 'empty', groups: [] }

export function getSearchView(input: SearchViewInput): SearchView {
  const { slug, searchTerm, response, isError, recentTasks, isCommandsOnly } = input

  const commandGroups = toCommandGroups(input.commands)

  if (isCommandsOnly) {
    if (commandGroups.length === 0) return EMPTY_VIEW

    return { state: 'list', groups: commandGroups }
  }

  if (searchTerm === '') {
    return {
      state: 'list',
      groups: [...toRecentGroups(slug, recentTasks), ...commandGroups],
    }
  }

  if (searchTerm.length < SEARCH_QUERY_MIN_LENGTH) return SHORT_VIEW

  if (response) {
    const groups = [...commandGroups, ...toSearchGroups(response)]

    if (groups.length === 0) return EMPTY_VIEW

    return { state: 'list', groups }
  }

  if (isError) return { state: 'error', groups: commandGroups }

  return { state: 'loading', groups: commandGroups }
}
