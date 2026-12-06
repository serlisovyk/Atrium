import { MutationObserver, QueryObserver } from '@tanstack/react-query'
import type { QueryClient, QueryKey } from '@tanstack/react-query'
import { describe, expect, test } from 'vitest'
import { API_QUERY_KEYS } from '@shared/config'
import { stubFetchHandler } from '@shared/testing/stub-fetch-handler'
import { API } from '../axios-instance'
import { createQueryClient } from './create-query-client'

const SLUG = 'ada-lab'

const NO_RETRY_DELAY = { defaultOptions: { queries: { retryDelay: 0 } } }

function runMutation(
  queryClient: QueryClient,
  meta?: { removes?: QueryKey[]; invalidates?: QueryKey[] },
) {
  const mutation = new MutationObserver(queryClient, {
    mutationFn: () => Promise.resolve('done'),
    meta,
  })

  return mutation.mutate()
}

function watchQuery(queryClient: QueryClient, queryKey: QueryKey) {
  let fetchCount = 0

  const observer = new QueryObserver(queryClient, {
    queryKey,
    queryFn: () => Promise.resolve(++fetchCount),
  })

  const unsubscribe = observer.subscribe(() => undefined)

  return { getFetchCount: () => fetchCount, unsubscribe }
}

function isInvalidated(queryClient: QueryClient, queryKey: QueryKey) {
  return queryClient.getQueryState(queryKey)?.isInvalidated
}

describe('createQueryClient mutation meta', () => {
  test('invalidates the keys of meta.invalidates and leaves the others', async () => {
    const queryClient = createQueryClient()

    queryClient.setQueryData(API_QUERY_KEYS.invites(SLUG), [])
    queryClient.setQueryData(API_QUERY_KEYS.members(SLUG), [])

    await runMutation(queryClient, { invalidates: [API_QUERY_KEYS.invites(SLUG)] })

    expect(isInvalidated(queryClient, API_QUERY_KEYS.invites(SLUG))).toBe(true)
    expect(isInvalidated(queryClient, API_QUERY_KEYS.members(SLUG))).toBe(false)
  })

  test('resolves the mutation only after the active queries refetched', async () => {
    const queryClient = createQueryClient()
    const { getFetchCount, unsubscribe } = watchQuery(
      queryClient,
      API_QUERY_KEYS.WORKSPACES,
    )

    await queryClient.query({
      queryKey: API_QUERY_KEYS.WORKSPACES,
      queryFn: () => Promise.resolve(0),
    })

    await runMutation(queryClient, { invalidates: [API_QUERY_KEYS.WORKSPACES] })

    expect(queryClient.getQueryState(API_QUERY_KEYS.WORKSPACES)?.fetchStatus).toBe(
      'idle',
    )
    expect(getFetchCount()).toBe(2)

    unsubscribe()
  })

  test('removes the queries of meta.removes and their descendants', async () => {
    const queryClient = createQueryClient()

    queryClient.setQueryData(API_QUERY_KEYS.workspace(SLUG), {})
    queryClient.setQueryData(API_QUERY_KEYS.members(SLUG), [])
    queryClient.setQueryData(API_QUERY_KEYS.workspace('other-lab'), {})
    queryClient.setQueryData(API_QUERY_KEYS.WORKSPACES, [])

    await runMutation(queryClient, {
      removes: [API_QUERY_KEYS.workspace(SLUG)],
      invalidates: [API_QUERY_KEYS.WORKSPACES],
    })

    expect(queryClient.getQueryData(API_QUERY_KEYS.workspace(SLUG))).toBeUndefined()
    expect(queryClient.getQueryData(API_QUERY_KEYS.members(SLUG))).toBeUndefined()
    expect(queryClient.getQueryData(API_QUERY_KEYS.workspace('other-lab'))).toEqual(
      {},
    )
    expect(isInvalidated(queryClient, API_QUERY_KEYS.WORKSPACES)).toBe(true)
  })

  test('removes before it invalidates, so a removed query is not refetched', async () => {
    const queryClient = createQueryClient()
    const { getFetchCount, unsubscribe } = watchQuery(
      queryClient,
      API_QUERY_KEYS.workspace(SLUG),
    )

    await queryClient.query({
      queryKey: API_QUERY_KEYS.workspace(SLUG),
      queryFn: () => Promise.resolve(0),
    })

    const fetchCountBefore = getFetchCount()

    await runMutation(queryClient, {
      removes: [API_QUERY_KEYS.workspace(SLUG)],
      invalidates: [API_QUERY_KEYS.workspace(SLUG)],
    })

    expect(getFetchCount()).toBe(fetchCountBefore)

    unsubscribe()
  })

  test('does nothing for a mutation without meta', async () => {
    const queryClient = createQueryClient()

    queryClient.setQueryData(API_QUERY_KEYS.WORKSPACES, [])

    await runMutation(queryClient)

    expect(isInvalidated(queryClient, API_QUERY_KEYS.WORKSPACES)).toBe(false)
  })
})

describe('createQueryClient query retries', () => {
  function requestProbe(queryClient: QueryClient) {
    return queryClient
      .query({ queryKey: ['probe'], queryFn: () => API.get('/probe') })
      .catch(() => undefined)
  }

  test('requests once when the server answers 404', async () => {
    const fetchMock = stubFetchHandler(() => Response.json({}, { status: 404 }))

    await requestProbe(createQueryClient(NO_RETRY_DELAY))

    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  test('retries twice when the server answers 500', async () => {
    const fetchMock = stubFetchHandler(() => Response.json({}, { status: 500 }))

    await requestProbe(createQueryClient(NO_RETRY_DELAY))

    expect(fetchMock).toHaveBeenCalledTimes(3)
  })

  test('retries twice when there is no answer', async () => {
    const fetchMock = stubFetchHandler(() =>
      Promise.reject(new TypeError('Failed to fetch')),
    )

    await requestProbe(createQueryClient(NO_RETRY_DELAY))

    expect(fetchMock).toHaveBeenCalledTimes(3)
  })

  test('lets the config set its own retry', async () => {
    const fetchMock = stubFetchHandler(() => Response.json({}, { status: 500 }))

    await requestProbe(
      createQueryClient({
        defaultOptions: { queries: { retry: false, retryDelay: 0 } },
      }),
    )

    expect(fetchMock).toHaveBeenCalledTimes(1)
  })
})
