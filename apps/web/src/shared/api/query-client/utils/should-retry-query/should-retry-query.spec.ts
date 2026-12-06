import { AxiosError, AxiosHeaders, type AxiosResponse } from 'axios'
import { describe, expect, test } from 'vitest'
import { shouldRetryQuery } from './should-retry-query'

function errorWithStatus(status: number) {
  const response: AxiosResponse = {
    status,
    statusText: '',
    data: {},
    headers: {},
    config: { headers: new AxiosHeaders() },
  }

  return new AxiosError(
    'failed',
    AxiosError.ERR_BAD_RESPONSE,
    undefined,
    null,
    response,
  )
}

describe('shouldRetryQuery', () => {
  test('retries an error without a response', () => {
    const error = new AxiosError('offline', AxiosError.ERR_NETWORK)

    expect(shouldRetryQuery(0, error)).toBe(true)
  })

  test('retries a 5xx answer', () => {
    expect(shouldRetryQuery(0, errorWithStatus(500))).toBe(true)
    expect(shouldRetryQuery(1, errorWithStatus(503))).toBe(true)
  })

  test('never retries a 4xx answer', () => {
    expect(shouldRetryQuery(0, errorWithStatus(400))).toBe(false)
    expect(shouldRetryQuery(0, errorWithStatus(401))).toBe(false)
    expect(shouldRetryQuery(0, errorWithStatus(403))).toBe(false)
    expect(shouldRetryQuery(0, errorWithStatus(404))).toBe(false)
  })

  test('stops after two retries', () => {
    expect(shouldRetryQuery(2, errorWithStatus(500))).toBe(false)
  })

  test('never retries an error that is not an axios error', () => {
    expect(shouldRetryQuery(0, new Error('invalid payload'))).toBe(false)
  })
})
