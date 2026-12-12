import { describe, expect, test } from 'vitest'
import type { CreateTaskTemplateRequest } from '@atrium/shared'
import { countRequests } from '@shared/testing/count-requests'
import { stubFetchHandler } from '@shared/testing/stub-fetch-handler'
import { BUG_TEMPLATE } from '@features/tasks/testing'
import { taskTemplatesService } from './task-templates.service'

const TEMPLATES_PATH = '/api/v1/workspaces/ada-lab/projects/WEB/task-templates'

describe('taskTemplatesService', () => {
  test('create posts the template and returns it', async () => {
    const fetchMock = stubFetchHandler(() =>
      Response.json({ template: BUG_TEMPLATE }, { status: 201 }),
    )

    const request: CreateTaskTemplateRequest = {
      name: 'Баг',
      titlePrefix: 'Баг:',
      description: '',
      labelIds: [],
      priority: 'none',
      estimateMinutes: null,
      points: 3,
    }

    await expect(
      taskTemplatesService.create('ada-lab', 'WEB', request),
    ).resolves.toEqual({ template: BUG_TEMPLATE })

    const [sent] = fetchMock.mock.calls[0] ?? []

    expect(countRequests(fetchMock, TEMPLATES_PATH)).toBe(1)
    expect(sent?.method).toBe('POST')
    await expect(sent?.clone().json()).resolves.toEqual(request)
  })

  test('update patches the template by its id', async () => {
    const fetchMock = stubFetchHandler(() =>
      Response.json({ template: BUG_TEMPLATE }),
    )

    await taskTemplatesService.update('ada-lab', 'WEB', BUG_TEMPLATE.id, {
      name: 'Defect',
    })

    const [sent] = fetchMock.mock.calls[0] ?? []

    expect(countRequests(fetchMock, `${TEMPLATES_PATH}/${BUG_TEMPLATE.id}`)).toBe(1)
    expect(sent?.method).toBe('PATCH')
    await expect(sent?.clone().json()).resolves.toEqual({ name: 'Defect' })
  })

  test('remove deletes the template by its id', async () => {
    const fetchMock = stubFetchHandler(() => new Response(null, { status: 204 }))

    await taskTemplatesService.remove('ada-lab', 'WEB', BUG_TEMPLATE.id)

    expect(countRequests(fetchMock, `${TEMPLATES_PATH}/${BUG_TEMPLATE.id}`)).toBe(1)
    expect(fetchMock.mock.calls[0]?.[0].method).toBe('DELETE')
  })
})
