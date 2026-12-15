import type { IncomingHttpHeaders } from 'node:http'
import type { NextFunction } from 'express'
import { describe, expect, test } from 'vitest'
import { TAB_ID_HEADER } from '@atrium/shared'
import {
  getRequestId,
  getTabId,
  requestContextMiddleware,
} from '@common/request-context'

const TAB_ID = '0199a1b2-c3d4-7e5f-8a6b-7c8d9e0f1a2b'

const REQUEST_ID = '5f0b6c1e-2a4d-4c8e-9b7a-1d2e3f4a5b6c'

const REQUEST_ID_HEADER = 'x-request-id'

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/

interface Outcome {
  tabId: string | null
  requestId: string | null
  headers: Record<string, string>
}

function runDuring(headers: IncomingHttpHeaders): Promise<Outcome> {
  return new Promise((resolve) => {
    const sent: Record<string, string> = {}

    const response = {
      setHeader: (name: string, value: string) => {
        sent[name.toLowerCase()] = value
      },
    }

    const next: NextFunction = () => {
      setTimeout(
        () =>
          resolve({
            tabId: getTabId(),
            requestId: getRequestId(),
            headers: sent,
          }),
        0,
      )
    }

    requestContextMiddleware({ headers }, response, next)
  })
}

async function readTabIdDuring(
  headers: IncomingHttpHeaders,
): Promise<string | null> {
  return (await runDuring(headers)).tabId
}

describe('getTabId', () => {
  test('is null outside a request', () => {
    expect(getTabId()).toBeNull()
  })

  test('reads the tab id of the header across async work', async () => {
    await expect(readTabIdDuring({ [TAB_ID_HEADER]: TAB_ID })).resolves.toBe(TAB_ID)
  })

  test.each([
    ['no header', {}],
    ['an empty one', { [TAB_ID_HEADER]: '' }],
    ['one that is not a UUID', { [TAB_ID_HEADER]: 'tab-1' }],
    ['a repeated one', { [TAB_ID_HEADER]: [TAB_ID, TAB_ID] }],
  ])('is null for %s', async (_name, headers) => {
    await expect(readTabIdDuring(headers)).resolves.toBeNull()
  })

  test('keeps two requests apart', async () => {
    const other = crypto.randomUUID()

    const results = await Promise.all([
      readTabIdDuring({ [TAB_ID_HEADER]: TAB_ID }),
      readTabIdDuring({ [TAB_ID_HEADER]: other }),
    ])

    expect(results).toEqual([TAB_ID, other])
  })
})

describe('getRequestId', () => {
  test('is null outside a request', () => {
    expect(getRequestId()).toBeNull()
  })

  test('keeps the id of a valid header and returns it in the response header', async () => {
    const outcome = await runDuring({ [REQUEST_ID_HEADER]: REQUEST_ID })

    expect(outcome.requestId).toBe(REQUEST_ID)
    expect(outcome.headers[REQUEST_ID_HEADER]).toBe(REQUEST_ID)
  })

  test.each([
    ['no header', {}],
    ['an empty one', { [REQUEST_ID_HEADER]: '' }],
    ['one that is not a UUID', { [REQUEST_ID_HEADER]: 'abc"}\nforged line' }],
    ['a repeated one', { [REQUEST_ID_HEADER]: [REQUEST_ID, REQUEST_ID] }],
  ])('makes a new id for %s', async (_name, headers) => {
    const outcome = await runDuring(headers)

    expect(outcome.requestId).toMatch(UUID_PATTERN)
    expect(outcome.requestId).not.toBe(REQUEST_ID)
    expect(outcome.headers[REQUEST_ID_HEADER]).toBe(outcome.requestId)
  })

  test('gives two requests without a header two different ids', async () => {
    const results = await Promise.all([runDuring({}), runDuring({})])

    expect(results[0].requestId).not.toBe(results[1].requestId)
  })
})
