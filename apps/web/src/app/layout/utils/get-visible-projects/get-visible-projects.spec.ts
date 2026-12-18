import { describe, expect, test } from 'vitest'
import { PROJECT } from '@features/projects/testing'
import { SIDEBAR_PROJECTS_LIMIT } from '../../constants'
import { getVisibleProjects } from './get-visible-projects'

function makeProject() {
  return {
    ...PROJECT,
    id: crypto.randomUUID(),
    key: crypto.randomUUID(),
    isSaved: false,
    taskCount: 0,
  }
}

function makeProjects(count: number) {
  return Array.from({ length: count }, makeProject)
}

describe('getVisibleProjects', () => {
  test('keeps every project up to the limit', () => {
    const projects = makeProjects(SIDEBAR_PROJECTS_LIMIT)

    expect(getVisibleProjects(projects, undefined)).toEqual(projects)
  })

  test('cuts a longer list to the first projects', () => {
    const projects = makeProjects(SIDEBAR_PROJECTS_LIMIT + 5)

    expect(getVisibleProjects(projects, undefined)).toEqual(
      projects.slice(0, SIDEBAR_PROJECTS_LIMIT),
    )
  })

  test('adds the open project beyond the limit after the first ones', () => {
    const open = makeProject()
    const projects = [...makeProjects(SIDEBAR_PROJECTS_LIMIT + 3), open]

    expect(getVisibleProjects(projects, open.key)).toEqual([
      ...projects.slice(0, SIDEBAR_PROJECTS_LIMIT),
      open,
    ])
  })

  test('does not repeat an open project that is already within the limit', () => {
    const projects = makeProjects(SIDEBAR_PROJECTS_LIMIT + 5)

    expect(getVisibleProjects(projects, projects[2]?.key)).toEqual(
      projects.slice(0, SIDEBAR_PROJECTS_LIMIT),
    )
  })

  test('ignores an open key that is not in the list', () => {
    const projects = makeProjects(SIDEBAR_PROJECTS_LIMIT + 1)

    expect(getVisibleProjects(projects, 'NOPE')).toEqual(
      projects.slice(0, SIDEBAR_PROJECTS_LIMIT),
    )
  })

  test('returns an empty list for no projects', () => {
    expect(getVisibleProjects([], 'WEB')).toEqual([])
  })
})
