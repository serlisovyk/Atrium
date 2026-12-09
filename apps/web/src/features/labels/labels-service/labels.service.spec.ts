import { describe, expect, test } from 'vitest'
import { countRequests } from '@shared/testing/count-requests'
import { stubFetchHandler } from '@shared/testing/stub-fetch-handler'
import { BUG_LABEL } from '../testing'
import { labelsService } from './labels.service'

const LABELS_PATH = '/api/v1/workspaces/ada-lab/projects/WEB/labels'

describe('labelsService', () => {
  test('list gets the labels of the project', async () => {
    const fetchMock = stubFetchHandler(() => Response.json({ labels: [BUG_LABEL] }))

    await expect(labelsService.list('ada-lab', 'WEB')).resolves.toEqual({
      labels: [BUG_LABEL],
    })

    expect(countRequests(fetchMock, LABELS_PATH)).toBe(1)
  })

  test('list rejects a payload that is not a list of labels', async () => {
    stubFetchHandler(() => Response.json({ labels: [{ id: 1 }] }))

    await expect(labelsService.list('ada-lab', 'WEB')).rejects.toThrow()
  })

  test('create posts the label and returns it', async () => {
    const fetchMock = stubFetchHandler(() =>
      Response.json({ label: BUG_LABEL }, { status: 201 }),
    )

    const request = { name: 'bug', color: 'red' } as const

    await expect(labelsService.create('ada-lab', 'WEB', request)).resolves.toEqual({
      label: BUG_LABEL,
    })

    const [sent] = fetchMock.mock.calls[0] ?? []

    expect(countRequests(fetchMock, LABELS_PATH)).toBe(1)
    expect(sent?.method).toBe('POST')
    await expect(sent?.json()).resolves.toEqual(request)
  })

  test('remove deletes one label by its id', async () => {
    const fetchMock = stubFetchHandler(() => new Response(null, { status: 204 }))

    await labelsService.remove('ada-lab', 'WEB', BUG_LABEL.id)

    const [sent] = fetchMock.mock.calls[0] ?? []

    expect(countRequests(fetchMock, `${LABELS_PATH}/${BUG_LABEL.id}`)).toBe(1)
    expect(sent?.method).toBe('DELETE')
  })

  test('update patches one label by its id', async () => {
    const fetchMock = stubFetchHandler(() => Response.json({ label: BUG_LABEL }))

    await labelsService.update('ada-lab', 'WEB', BUG_LABEL.id, { name: 'defect' })

    const [sent] = fetchMock.mock.calls[0] ?? []

    expect(countRequests(fetchMock, `${LABELS_PATH}/${BUG_LABEL.id}`)).toBe(1)
    expect(sent?.method).toBe('PATCH')
    await expect(sent?.json()).resolves.toEqual({ name: 'defect' })
  })
})
