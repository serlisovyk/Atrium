import { QueryClient } from '@tanstack/react-query'
import { isNotFound } from '@tanstack/react-router'
import { HttpStatusCode } from 'axios'
import { describe, expect, test } from 'vitest'
import { ERROR_CODE } from '@atrium/shared'
import { parseApiError } from '@shared/api'
import { API_QUERY_KEYS } from '@shared/config'
import { errorResponse } from '@shared/testing/error-response'
import { stubFetchHandler } from '@shared/testing/stub-fetch-handler'
import { WORKSPACE } from '../../testing'
import { loadWorkspace } from './load-workspace'

const SLUG = 'ada-lab'

async function readFailure(status: number, code: string) {
  stubFetchHandler(() => errorResponse(status, code))

  return loadWorkspace(new QueryClient(), SLUG).catch((error: unknown) => error)
}

describe('loadWorkspace', () => {
  test('answers from the cache without asking the API again', async () => {
    const fetchMock = stubFetchHandler(() => errorResponse(500, ERROR_CODE.INTERNAL))

    const queryClient = new QueryClient()

    queryClient.setQueryData(API_QUERY_KEYS.workspace(SLUG), {
      workspace: WORKSPACE,
    })

    await expect(loadWorkspace(queryClient, SLUG)).resolves.toEqual(WORKSPACE)
    expect(fetchMock).not.toHaveBeenCalled()
  })

  test('turns a NOT_FOUND answer into the not-found of the router', async () => {
    const failure = await readFailure(HttpStatusCode.NotFound, ERROR_CODE.NOT_FOUND)

    expect(isNotFound(failure)).toBe(true)
  })

  test('passes any other error of the API on as it is', async () => {
    const failure = await readFailure(
      HttpStatusCode.InternalServerError,
      ERROR_CODE.INTERNAL,
    )

    expect(isNotFound(failure)).toBe(false)
    expect(parseApiError(failure).code).toBe(ERROR_CODE.INTERNAL)
  })
})
