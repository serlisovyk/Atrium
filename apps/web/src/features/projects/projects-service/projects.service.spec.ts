import { describe, expect, test } from 'vitest'
import { countRequests } from '@shared/testing/count-requests'
import { stubFetchHandler } from '@shared/testing/stub-fetch-handler'
import { PROJECT, PROJECT_GUEST, SECOND_PROJECT } from '../testing'
import { projectsService } from './projects.service'

const PROJECTS_PATH = '/api/v1/workspaces/ada-lab/projects'

describe('projectsService', () => {
  test('list gets the projects of the workspace', async () => {
    const projects = [
      { ...PROJECT, isSaved: false, taskCount: 2 },
      { ...SECOND_PROJECT, isSaved: false, taskCount: 0 },
    ]

    const fetchMock = stubFetchHandler(() => Response.json({ projects }))

    await expect(projectsService.list('ada-lab')).resolves.toEqual({ projects })
    expect(countRequests(fetchMock, PROJECTS_PATH)).toBe(1)
    expect(fetchMock.mock.calls[0]?.[0].method).toBe('GET')
  })

  test('open gets one project by its key', async () => {
    const fetchMock = stubFetchHandler(() =>
      Response.json({ project: { ...PROJECT, isSaved: false } }),
    )

    await expect(projectsService.open('ada-lab', 'WEB')).resolves.toEqual({
      project: { ...PROJECT, isSaved: false },
    })
    expect(countRequests(fetchMock, `${PROJECTS_PATH}/WEB`)).toBe(1)
  })

  test('open encodes the key into one path segment', async () => {
    const fetchMock = stubFetchHandler(() =>
      Response.json({ project: { ...PROJECT, isSaved: false } }),
    )

    await projectsService.open('ada-lab', '../me')

    expect(new URL(fetchMock.mock.calls[0]?.[0].url ?? '').pathname).toBe(
      `${PROJECTS_PATH}/..%2Fme`,
    )
  })

  test('create posts the request and returns the project', async () => {
    const fetchMock = stubFetchHandler(() =>
      Response.json({ project: { ...PROJECT, isSaved: false } }, { status: 201 }),
    )

    await expect(
      projectsService.create('ada-lab', {
        name: 'Website',
        key: 'WEB',
        description: '',
      }),
    ).resolves.toEqual({ project: { ...PROJECT, isSaved: false } })

    const [request] = fetchMock.mock.calls[0] ?? []

    expect(request?.method).toBe('POST')
    expect(new URL(request?.url ?? '').pathname).toBe(PROJECTS_PATH)
    await expect(request?.json()).resolves.toEqual({
      name: 'Website',
      key: 'WEB',
      description: '',
    })
  })

  test('createSample posts without a body to the sample route and returns the project', async () => {
    const fetchMock = stubFetchHandler(() =>
      Response.json({ project: { ...PROJECT, isSaved: false } }, { status: 201 }),
    )

    await expect(projectsService.createSample('ada-lab')).resolves.toEqual({
      project: { ...PROJECT, isSaved: false },
    })

    const [request] = fetchMock.mock.calls[0] ?? []

    expect(request?.method).toBe('POST')
    expect(new URL(request?.url ?? '').pathname).toBe(`${PROJECTS_PATH}/sample`)
  })

  test('update patches the name and the description', async () => {
    const fetchMock = stubFetchHandler(() =>
      Response.json({ project: { ...PROJECT, isSaved: false } }),
    )

    await expect(
      projectsService.update('ada-lab', 'WEB', {
        name: 'Site',
        description: 'A site',
      }),
    ).resolves.toEqual({ project: { ...PROJECT, isSaved: false } })

    const [request] = fetchMock.mock.calls[0] ?? []

    expect(request?.method).toBe('PATCH')
    expect(new URL(request?.url ?? '').pathname).toBe(`${PROJECTS_PATH}/WEB`)
    await expect(request?.json()).resolves.toEqual({
      name: 'Site',
      description: 'A site',
    })
  })

  test.each(['archive', 'restore'] as const)(
    '%s posts to its own path and returns the project',
    async (action) => {
      const fetchMock = stubFetchHandler(() =>
        Response.json({ project: { ...PROJECT, isSaved: false } }),
      )

      await expect(projectsService[action]('ada-lab', 'WEB')).resolves.toEqual({
        project: { ...PROJECT, isSaved: false },
      })

      const [request] = fetchMock.mock.calls[0] ?? []

      expect(request?.method).toBe('POST')
      expect(new URL(request?.url ?? '').pathname).toBe(
        `${PROJECTS_PATH}/WEB/${action}`,
      )
    },
  )

  test('remove deletes the project with its key as the confirmation', async () => {
    const fetchMock = stubFetchHandler(() => new Response(null, { status: 204 }))

    await projectsService.remove('ada-lab', 'WEB', { key: 'WEB' })

    const [request] = fetchMock.mock.calls[0] ?? []

    expect(request?.method).toBe('DELETE')
    expect(new URL(request?.url ?? '').pathname).toBe(`${PROJECTS_PATH}/WEB`)
    await expect(request?.json()).resolves.toEqual({ key: 'WEB' })
  })

  test('listGuests gets the guests of the project', async () => {
    const fetchMock = stubFetchHandler(() =>
      Response.json({ guests: [PROJECT_GUEST] }),
    )

    await expect(projectsService.listGuests('ada-lab', 'WEB')).resolves.toEqual({
      guests: [PROJECT_GUEST],
    })
    expect(countRequests(fetchMock, `${PROJECTS_PATH}/WEB/guests`)).toBe(1)
    expect(fetchMock.mock.calls[0]?.[0].method).toBe('GET')
  })

  test('addGuest posts the user id and returns the guest', async () => {
    const fetchMock = stubFetchHandler(() =>
      Response.json({ guest: PROJECT_GUEST }, { status: 201 }),
    )

    await expect(
      projectsService.addGuest('ada-lab', 'WEB', { userId: PROJECT_GUEST.userId }),
    ).resolves.toEqual({ guest: PROJECT_GUEST })

    const [request] = fetchMock.mock.calls[0] ?? []

    expect(request?.method).toBe('POST')
    expect(new URL(request?.url ?? '').pathname).toBe(`${PROJECTS_PATH}/WEB/guests`)
    await expect(request?.json()).resolves.toEqual({ userId: PROJECT_GUEST.userId })
  })

  test('removeGuest deletes the guest by the user id', async () => {
    const fetchMock = stubFetchHandler(() => new Response(null, { status: 204 }))

    await projectsService.removeGuest('ada-lab', 'WEB', PROJECT_GUEST.userId)

    const [request] = fetchMock.mock.calls[0] ?? []

    expect(request?.method).toBe('DELETE')
    expect(new URL(request?.url ?? '').pathname).toBe(
      `${PROJECTS_PATH}/WEB/guests/${PROJECT_GUEST.userId}`,
    )
  })

  test('rejects an answer that fails its schema', async () => {
    stubFetchHandler(() => Response.json({ project: { name: 'Website' } }))

    await expect(projectsService.open('ada-lab', 'WEB')).rejects.toThrow()
  })

  test('rejects a 404 with the error of the request', async () => {
    stubFetchHandler(() => Response.json({}, { status: 404 }))

    await expect(projectsService.open('ada-lab', 'NOPE')).rejects.toMatchObject({
      response: { status: 404 },
    })
  })
})
