import { describe, expect, test } from 'vitest'
import type { ProjectListItem, SavedProjectItem } from '@atrium/shared'
import { PROJECT, SECOND_PROJECT } from '@features/projects/testing'
import { SAVED_PROJECT_ITEM } from '@features/saved/testing'
import { splitFavouriteProjects } from './split-favourite-projects'

function listed(project: typeof PROJECT, isSaved: boolean): ProjectListItem {
  return { ...project, isSaved, taskCount: 0 }
}

function savedItem(project: typeof PROJECT): SavedProjectItem {
  return {
    ...SAVED_PROJECT_ITEM,
    id: crypto.randomUUID(),
    project: { id: project.id, key: project.key, name: project.name },
  }
}

const THIRD_PROJECT = {
  ...PROJECT,
  id: crypto.randomUUID(),
  key: 'OPS',
  name: 'Ops',
}

describe('splitFavouriteProjects', () => {
  test('splits the saved projects off and keeps the order of the rest', () => {
    const projects = [
      listed(PROJECT, false),
      listed(SECOND_PROJECT, true),
      listed(THIRD_PROJECT, false),
    ]

    const { favourites, others } = splitFavouriteProjects(projects, undefined)

    expect(favourites.map(({ key }) => key)).toEqual(['MOB'])
    expect(others.map(({ key }) => key)).toEqual(['WEB', 'OPS'])
  })

  test('puts the earliest saved first, as the API lists the newest first', () => {
    const projects = [listed(PROJECT, true), listed(SECOND_PROJECT, true)]

    const newestFirst = [savedItem(SECOND_PROJECT), savedItem(PROJECT)]

    const { favourites } = splitFavouriteProjects(projects, newestFirst)

    expect(favourites.map(({ key }) => key)).toEqual(['WEB', 'MOB'])
  })

  test('puts a saved project the saved list lacks last', () => {
    const projects = [listed(PROJECT, true), listed(SECOND_PROJECT, true)]

    const { favourites } = splitFavouriteProjects(projects, [
      savedItem(SECOND_PROJECT),
    ])

    expect(favourites.map(({ key }) => key)).toEqual(['MOB', 'WEB'])
  })

  test('keeps the order of the list while the saved list is not there', () => {
    const projects = [listed(SECOND_PROJECT, true), listed(PROJECT, true)]

    const { favourites } = splitFavouriteProjects(projects, undefined)

    expect(favourites.map(({ key }) => key)).toEqual(['MOB', 'WEB'])
  })

  test('has no favourite when nothing is saved', () => {
    const { favourites, others } = splitFavouriteProjects(
      [listed(PROJECT, false)],
      undefined,
    )

    expect(favourites).toEqual([])
    expect(others).toHaveLength(1)
  })
})
