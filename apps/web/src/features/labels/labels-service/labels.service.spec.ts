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
})
