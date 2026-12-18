import { describe, expect, test } from 'vitest'
import { PROJECT, SECOND_PROJECT } from '@features/projects/testing'
import { patchProjectListSaved } from './patch-project-list-saved'

const LISTED = [PROJECT, SECOND_PROJECT].map((project) => ({
  ...project,
  isSaved: false,
  taskCount: 0,
}))

describe('patchProjectListSaved', () => {
  test('sets the flag of the project with the id and leaves the others', () => {
    const patched = patchProjectListSaved({ projects: LISTED }, PROJECT.id, true)

    expect(patched?.projects.map(({ isSaved }) => isSaved)).toEqual([true, false])
  })

  test('keeps the rest of every project', () => {
    const patched = patchProjectListSaved({ projects: LISTED }, PROJECT.id, true)

    expect(patched?.projects[0]).toEqual({ ...LISTED[0], isSaved: true })
  })

  test('has nothing to patch without a cached list', () => {
    expect(patchProjectListSaved(undefined, PROJECT.id, true)).toBeUndefined()
  })
})
