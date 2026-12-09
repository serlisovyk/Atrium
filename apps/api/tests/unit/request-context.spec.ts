import type { IncomingHttpHeaders } from 'node:http'
import type { NextFunction } from 'express'
import { describe, expect, test } from 'vitest'
import { TAB_ID_HEADER } from '@atrium/shared'
import { getTabId, requestContextMiddleware } from '@common/request-context'

const TAB_ID = '0199a1b2-c3d4-7e5f-8a6b-7c8d9e0f1a2b'

function readTabIdDuring(headers: IncomingHttpHeaders): Promise<string | null> {
  return new Promise((resolve) => {
    const next: NextFunction = () => {
      setTimeout(() => resolve(getTabId()), 0)
    }

    requestContextMiddleware({ headers }, undefined, next)
  })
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
