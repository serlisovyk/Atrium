import { AxiosError, AxiosHeaders } from 'axios'
import { describe, expect, test } from 'vitest'
import { getOwnedWorkspaces } from './get-owned-workspaces'

const WORKSPACES = [{ slug: 'ada-lab', name: 'Ada Lab' }]

function apiError(code: string, details?: unknown) {
  return new AxiosError('Request failed', undefined, undefined, undefined, {
    status: 409,
    statusText: '',
    headers: {},
    config: { headers: new AxiosHeaders() },
    data: { error: { code, message: 'An English message', details } },
  })
}

describe('getOwnedWorkspaces', () => {
  test('reads the workspaces of the refusal', () => {
    const error = apiError('OWNS_WORKSPACES', { workspaces: WORKSPACES })

    expect(getOwnedWorkspaces(error)).toEqual(WORKSPACES)
  })

  test.each([
    ['another code', apiError('CONFLICT', { workspaces: WORKSPACES })],
    ['details of another shape', apiError('OWNS_WORKSPACES', { workspaces: 1 })],
    ['an error that is not an answer', new Error('offline')],
    ['no error', null],
  ])('gives none for %s', (_name, error) => {
    expect(getOwnedWorkspaces(error)).toEqual([])
  })
})
