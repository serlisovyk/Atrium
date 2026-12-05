import { describe, expect, test } from 'vitest'
import { stubFetchHandler } from '@shared/testing/stub-fetch-handler'
import { apiClient } from '../../api-client'
import { parseApiError } from './parse-api-error'

const UNPARSED_ERROR = { code: undefined, fieldErrors: {} }

async function catchRequestError(response: () => Response) {
  stubFetchHandler(response)

  return apiClient.post('/auth/register').catch((error: unknown) => error)
}

describe('parseApiError', () => {
  test('takes the code and the field codes of the error envelope', async () => {
    const error = await catchRequestError(() =>
      Response.json(
        {
          error: {
            code: 'CONFLICT',
            message: 'Email is already taken',
            details: { email: 'EMAIL_TAKEN' },
          },
        },
        { status: 409 },
      ),
    )

    expect(parseApiError(error)).toEqual({
      code: 'CONFLICT',
      fieldErrors: { email: 'EMAIL_TAKEN' },
    })
  })

  test('has no field errors for an envelope without details', async () => {
    const error = await catchRequestError(() =>
      Response.json(
        { error: { code: 'INVALID_CREDENTIALS', message: 'Invalid' } },
        { status: 401 },
      ),
    )

    expect(parseApiError(error)).toEqual({
      code: 'INVALID_CREDENTIALS',
      fieldErrors: {},
    })
  })

  test('drops details that are not field codes but keeps the code', async () => {
    const error = await catchRequestError(() =>
      Response.json(
        {
          error: {
            code: 'VALIDATION_FAILED',
            message: 'Invalid',
            details: { email: 'Invalid email address' },
          },
        },
        { status: 400 },
      ),
    )

    expect(parseApiError(error)).toEqual({
      code: 'VALIDATION_FAILED',
      fieldErrors: {},
    })
  })

  test('has no code for an answer that is not an error envelope', async () => {
    const error = await catchRequestError(() =>
      Response.json({ oops: true }, { status: 502 }),
    )

    expect(parseApiError(error)).toEqual(UNPARSED_ERROR)
  })

  test('has no code for a network error and for a value that is not an error', async () => {
    stubFetchHandler(() => {
      throw new TypeError('Failed to fetch')
    })

    const error = await apiClient
      .post('/auth/login')
      .catch((cause: unknown) => cause)

    expect(parseApiError(error)).toEqual(UNPARSED_ERROR)
    expect(parseApiError('boom')).toEqual(UNPARSED_ERROR)
    expect(parseApiError(undefined)).toEqual(UNPARSED_ERROR)
  })
})
