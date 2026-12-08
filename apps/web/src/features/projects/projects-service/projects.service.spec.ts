import { describe, expect, test } from 'vitest'
import { countRequests } from '@shared/testing/count-requests'
import { stubFetchHandler } from '@shared/testing/stub-fetch-handler'
import { PROJECT, SECOND_PROJECT } from '../testing'
import { projectsService } from './projects.service'

const PROJECTS_PATH = '/api/v1/workspaces/ada-lab/projects'

describe('projectsService', () => {
  test('list gets the projects of the workspace', async () => {
    const fetchMock = stubFetchHandler(() =>
      Response.json({ projects: [PROJECT, SECOND_PROJECT] }),
    )

    await expect(projectsService.list('ada-lab')).resolves.toEqual({
      projects: [PROJECT, SECOND_PROJECT],
    })
    expect(countRequests(fetchMock, PROJECTS_PATH)).toBe(1)
    expect(fetchMock.mock.calls[0]?.[0].method).toBe('GET')
  })

  test('open gets one project by its key', async () => {
    const fetchMock = stubFetchHandler(() => Response.json({ project: PROJECT }))

    await expect(projectsService.open('ada-lab', 'WEB')).resolves.toEqual({
      project: PROJECT,
    })
    expect(countRequests(fetchMock, `${PROJECTS_PATH}/WEB`)).toBe(1)
  })

  test('open encodes the key into one path segment', async () => {
    const fetchMock = stubFetchHandler(() => Response.json({ project: PROJECT }))

    await projectsService.open('ada-lab', '../me')

    expect(new URL(fetchMock.mock.calls[0]?.[0].url ?? '').pathname).toBe(
      `${PROJECTS_PATH}/..%2Fme`,
    )
  })

  test('create posts the request and returns the project', async () => {
    const fetchMock = stubFetchHandler(() =>
      Response.json({ project: PROJECT }, { status: 201 }),
    )

    await expect(
      projectsService.create('ada-lab', {
        name: 'Website',
        key: 'WEB',
        description: '',
      }),
    ).resolves.toEqual({ project: PROJECT })

    const [request] = fetchMock.mock.calls[0] ?? []

    expect(request?.method).toBe('POST')
    expect(new URL(request?.url ?? '').pathname).toBe(PROJECTS_PATH)
    await expect(request?.json()).resolves.toEqual({
      name: 'Website',
      key: 'WEB',
      description: '',
    })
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
