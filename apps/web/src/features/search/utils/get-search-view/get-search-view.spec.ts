import { describe, expect, test } from 'vitest'
import { NEW_TASK_COMMAND, THEME_COMMAND } from '@features/commands/testing'
import type { SearchViewInput } from '../../types'
import {
  EMPTY_SEARCH_RESPONSE,
  SEARCH_COMMENT_RESPONSE,
  SEARCH_RESPONSE,
} from '../../testing'
import { getSearchView } from './get-search-view'

const RECENT_TASK = {
  workspaceSlug: 'ada-lab',
  projectKey: 'WEB',
  number: 1,
  title: 'Draw the footer',
  openedAt: 5,
}

const INPUT: SearchViewInput = {
  slug: 'ada-lab',
  searchTerm: '',
  response: undefined,
  isError: false,
  recentTasks: [],
  commands: [],
  isCommandsOnly: false,
}

describe('getSearchView', () => {
  test('lists the commands alone when there is no text and no recent task', () => {
    const view = getSearchView({ ...INPUT, commands: [NEW_TASK_COMMAND] })

    expect(view.state).toBe('list')
    expect(view.groups.map(({ id }) => id)).toEqual(['commands'])
    expect(view.groups[0]?.items.map(({ id }) => id)).toEqual(['command-newTask'])
  })

  test('lists the recent tasks of the workspace while there is no text', () => {
    const view = getSearchView({
      ...INPUT,
      recentTasks: [RECENT_TASK, { ...RECENT_TASK, workspaceSlug: 'other' }],
    })

    expect(view.state).toBe('list')
    expect(view.groups.map(({ id }) => id)).toEqual(['recent'])
    expect(view.groups[0]?.items).toHaveLength(1)
  })

  test('puts the commands after the recent tasks while there is no text', () => {
    const view = getSearchView({
      ...INPUT,
      recentTasks: [RECENT_TASK],
      commands: [NEW_TASK_COMMAND, THEME_COMMAND],
    })

    expect(view.groups.map(({ id }) => id)).toEqual(['recent', 'commands'])
  })

  test('puts the commands before the groups of the answer', () => {
    const view = getSearchView({
      ...INPUT,
      searchTerm: 'foot',
      response: SEARCH_RESPONSE,
      commands: [NEW_TASK_COMMAND],
    })

    expect(view.groups.map(({ id }) => id)).toEqual([
      'commands',
      'tasks',
      'projects',
    ])
  })

  test('keeps the commands while the answer loads or failed', () => {
    const input = { ...INPUT, searchTerm: 'foot', commands: [NEW_TASK_COMMAND] }

    expect(getSearchView(input).state).toBe('loading')
    expect(getSearchView(input).groups.map(({ id }) => id)).toEqual(['commands'])
    expect(getSearchView({ ...input, isError: true }).state).toBe('error')
    expect(getSearchView({ ...input, isError: true }).groups).toHaveLength(1)
  })

  test('shows the commands alone when the answer has no rows', () => {
    const view = getSearchView({
      ...INPUT,
      searchTerm: 'foot',
      response: EMPTY_SEARCH_RESPONSE,
      commands: [NEW_TASK_COMMAND],
    })

    expect(view.state).toBe('list')
    expect(view.groups.map(({ id }) => id)).toEqual(['commands'])
  })

  test('shows only the commands for the prefix, whatever the answer', () => {
    const view = getSearchView({
      ...INPUT,
      searchTerm: 'foot',
      response: SEARCH_RESPONSE,
      commands: [NEW_TASK_COMMAND],
      isCommandsOnly: true,
    })

    expect(view.groups.map(({ id }) => id)).toEqual(['commands'])
  })

  test('is empty for the prefix when no command matches', () => {
    expect(
      getSearchView({ ...INPUT, searchTerm: 'zzz', isCommandsOnly: true }).state,
    ).toBe('empty')
  })

  test('asks for more characters for a text of one', () => {
    expect(getSearchView({ ...INPUT, searchTerm: 'f' }).state).toBe('short')
  })

  test('is loading with a text and no answer', () => {
    expect(getSearchView({ ...INPUT, searchTerm: 'foot' }).state).toBe('loading')
  })

  test('is an error with a text, no answer and a failed request', () => {
    expect(
      getSearchView({ ...INPUT, searchTerm: 'foot', isError: true }).state,
    ).toBe('error')
  })

  test('builds a group for each kind that has rows, tasks first', () => {
    const view = getSearchView({
      ...INPUT,
      searchTerm: 'foot',
      response: SEARCH_RESPONSE,
    })

    expect(view.state).toBe('list')
    expect(view.groups.map(({ id }) => id)).toEqual(['tasks', 'projects'])
  })

  test('puts the comments after the tasks and the projects', () => {
    const view = getSearchView({
      ...INPUT,
      searchTerm: 'foot',
      response: SEARCH_COMMENT_RESPONSE,
    })

    expect(view.groups.map(({ id }) => id)).toEqual([
      'tasks',
      'projects',
      'comments',
    ])
    expect(view.groups[2]?.items.map(({ id }) => id)).toEqual([
      'comment-e0000000-0000-4000-8000-000000000001',
    ])
  })

  test('shows only the comments when nothing else was found', () => {
    const view = getSearchView({
      ...INPUT,
      searchTerm: 'foot',
      response: { ...SEARCH_COMMENT_RESPONSE, tasks: [], projects: [] },
    })

    expect(view.state).toBe('list')
    expect(view.groups.map(({ id }) => id)).toEqual(['comments'])
  })

  test('leaves out a group with no rows', () => {
    const view = getSearchView({
      ...INPUT,
      searchTerm: 'foot',
      response: { ...SEARCH_RESPONSE, projects: [] },
    })

    expect(view.groups.map(({ id }) => id)).toEqual(['tasks'])
  })

  test('is empty when the answer has no rows', () => {
    expect(
      getSearchView({ ...INPUT, searchTerm: 'zzz', response: EMPTY_SEARCH_RESPONSE })
        .state,
    ).toBe('empty')
  })
})
