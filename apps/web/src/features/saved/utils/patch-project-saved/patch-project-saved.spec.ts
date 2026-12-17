import { describe, expect, test } from 'vitest'
import { PROJECT } from '@features/projects/testing'
import { patchProjectSaved } from './patch-project-saved'

describe('patchProjectSaved', () => {
  test('sets the flag of the project', () => {
    const response = { project: { ...PROJECT, isSaved: false } }

    expect(patchProjectSaved(response, true)).toEqual({
      project: { ...PROJECT, isSaved: true },
    })
  })

  test('has nothing to patch without a cached project', () => {
    expect(patchProjectSaved(undefined, true)).toBeUndefined()
  })
})
