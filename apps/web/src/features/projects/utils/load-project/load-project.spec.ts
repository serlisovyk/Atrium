import { QueryClient } from '@tanstack/react-query'
import { isNotFound } from '@tanstack/react-router'
import { HttpStatusCode } from 'axios'
import { describe, expect, test } from 'vitest'
import { ERROR_CODE } from '@atrium/shared'
import { parseApiError } from '@shared/api'
import { API_QUERY_KEYS } from '@shared/config'
import { errorResponse } from '@shared/testing/error-response'
import { stubFetchHandler } from '@shared/testing/stub-fetch-handler'
import { PROJECT } from '../../testing'
import { loadProject } from './load-project'

async function readFailure(status: number, code: string) {
  stubFetchHandler(() => errorResponse(status, code))

  return loadProject(new QueryClient(), 'ada-lab', 'WEB').catch(
    (error: unknown) => error,
  )
}

describe('loadProject', () => {
  test('answers from the cache without asking the API again', async () => {
    const fetchMock = stubFetchHandler(() => errorResponse(500, ERROR_CODE.INTERNAL))

    const queryClient = new QueryClient()

    queryClient.setQueryData(API_QUERY_KEYS.project('ada-lab', 'WEB'), {
      project: PROJECT,
    })

    await expect(loadProject(queryClient, 'ada-lab', 'WEB')).resolves.toEqual(
      PROJECT,
    )
    expect(fetchMock).not.toHaveBeenCalled()
  })

  test('returns the project', async () => {
    stubFetchHandler(() =>
      Response.json({ project: { ...PROJECT, isSaved: false } }),
    )

    await expect(loadProject(new QueryClient(), 'ada-lab', 'WEB')).resolves.toEqual({
      ...PROJECT,
      isSaved: false,
    })
  })

  test('turns a NOT_FOUND answer into the not-found of the router', async () => {
    const failure = await readFailure(HttpStatusCode.NotFound, ERROR_CODE.NOT_FOUND)

    expect(isNotFound(failure)).toBe(true)
  })

  test('turns a malformed key into the not-found of the router', async () => {
    const failure = await readFailure(
      HttpStatusCode.BadRequest,
      ERROR_CODE.VALIDATION_FAILED,
    )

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
