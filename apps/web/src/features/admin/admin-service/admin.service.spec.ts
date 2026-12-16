import { describe, expect, test } from 'vitest'
import { stubFetchHandler } from '@shared/testing/stub-fetch-handler'
import {
  ACTIVE_USER,
  ADMIN_JOBS,
  BANNED_USER,
  CLEANUP_JOB,
  RESET_LINK_TOKEN,
} from '../testing'
import { adminService } from './admin.service'

const USERS_PATH = '/api/v1/admin/users'

const JOBS_PATH = '/api/v1/admin/jobs'

const EXPIRES_AT = '2026-12-07T10:00:00.000Z'

describe('adminService', () => {
  test('listUsers gets a page of accounts with the search term', async () => {
    const answer = { users: [ACTIVE_USER], total: 1, page: 2, pageSize: 20 }
    const fetchMock = stubFetchHandler(() => Response.json(answer))

    await expect(
      adminService.listUsers({ searchTerm: 'linus', page: 2 }),
    ).resolves.toEqual(answer)

    const [request] = fetchMock.mock.calls[0] ?? []
    const { pathname, searchParams } = new URL(request?.url ?? '')

    expect(request?.method).toBe('GET')
    expect(pathname).toBe(USERS_PATH)
    expect(searchParams.get('searchTerm')).toBe('linus')
    expect(searchParams.get('page')).toBe('2')
  })

  test('listUsers leaves an empty search term out', async () => {
    const fetchMock = stubFetchHandler(() =>
      Response.json({ users: [], total: 0, page: 1, pageSize: 20 }),
    )

    await adminService.listUsers({ page: 1 })

    const [request] = fetchMock.mock.calls[0] ?? []

    expect(new URL(request?.url ?? '').searchParams.has('searchTerm')).toBe(false)
  })

  test('banUser posts the reason and returns the account', async () => {
    const banned = {
      ...ACTIVE_USER,
      bannedAt: BANNED_USER.bannedAt,
      banReason: 'Spam',
    }
    const fetchMock = stubFetchHandler(() => Response.json({ user: banned }))

    await expect(
      adminService.banUser(ACTIVE_USER.id, { reason: 'Spam' }),
    ).resolves.toEqual({ user: banned })

    const [request] = fetchMock.mock.calls[0] ?? []

    expect(request?.method).toBe('POST')
    expect(new URL(request?.url ?? '').pathname).toBe(
      `${USERS_PATH}/${ACTIVE_USER.id}/ban`,
    )
    await expect(request?.json()).resolves.toEqual({ reason: 'Spam' })
  })

  test('unbanUser posts to the unban path', async () => {
    const fetchMock = stubFetchHandler(() => Response.json({ user: BANNED_USER }))

    await adminService.unbanUser(BANNED_USER.id)

    const [request] = fetchMock.mock.calls[0] ?? []

    expect(request?.method).toBe('POST')
    expect(new URL(request?.url ?? '').pathname).toBe(
      `${USERS_PATH}/${BANNED_USER.id}/unban`,
    )
  })

  test('createResetLink posts and returns the token with its expiry', async () => {
    const answer = { token: RESET_LINK_TOKEN, expiresAt: EXPIRES_AT }
    const fetchMock = stubFetchHandler(() => Response.json(answer, { status: 201 }))

    await expect(adminService.createResetLink(ACTIVE_USER.id)).resolves.toEqual(
      answer,
    )
    expect(new URL(fetchMock.mock.calls[0]?.[0].url ?? '').pathname).toBe(
      `${USERS_PATH}/${ACTIVE_USER.id}/reset-link`,
    )
  })

  test('listJobs gets the state of every job', async () => {
    const fetchMock = stubFetchHandler(() => Response.json({ jobs: ADMIN_JOBS }))

    await expect(adminService.listJobs()).resolves.toEqual({ jobs: ADMIN_JOBS })

    const [request] = fetchMock.mock.calls[0] ?? []

    expect(request?.method).toBe('GET')
    expect(new URL(request?.url ?? '').pathname).toBe(JOBS_PATH)
  })

  test('listJobs rejects an answer that is not a list of jobs', async () => {
    stubFetchHandler(() => Response.json({ jobs: [{ name: 'cleanup-expired' }] }))

    await expect(adminService.listJobs()).rejects.toThrow()
  })

  test('runJob posts to the run path of the job and returns its name', async () => {
    const answer = { queue: CLEANUP_JOB.queue, name: CLEANUP_JOB.name }
    const fetchMock = stubFetchHandler(() => Response.json(answer, { status: 202 }))

    await expect(adminService.runJob(CLEANUP_JOB.name)).resolves.toEqual(answer)

    const [request] = fetchMock.mock.calls[0] ?? []

    expect(request?.method).toBe('POST')
    expect(new URL(request?.url ?? '').pathname).toBe(
      `${JOBS_PATH}/cleanup-expired/run`,
    )
  })
})
