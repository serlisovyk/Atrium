import { describe, expect, test } from 'vitest'
import { z, ZodError } from 'zod'
import { stubFetchHandler } from '@shared/testing/stub-fetch-handler'
import { BaseService } from './base.service'

const itemSchema = z.object({ id: z.number(), name: z.string() })

class ItemService extends BaseService {
  getItem() {
    return this.get('/item', itemSchema)
  }

  createItem(name: string) {
    return this.post('/item', itemSchema, { name })
  }

  renameItem(name: string) {
    return this.patch('/item', itemSchema, { name })
  }

  replaceItem(name: string) {
    return this.put('/item', itemSchema, { name })
  }

  removeItem() {
    return this.delete('/item', itemSchema)
  }
}

const service = new ItemService()

describe('BaseService', () => {
  test('returns the answer parsed by the schema', async () => {
    stubFetchHandler(() => Response.json({ id: 1, name: 'Ada', extra: true }))

    await expect(service.getItem()).resolves.toEqual({ id: 1, name: 'Ada' })
  })

  test('calls the API prefix with the credentials of the page', async () => {
    const fetchMock = stubFetchHandler(() => Response.json({ id: 1, name: 'Ada' }))

    await service.getItem()

    const [request] = fetchMock.mock.calls[0] ?? []

    expect(request?.url).toMatch(/\/api\/v1\/item$/)
    expect(request?.credentials).toBe('include')
  })

  test.each([
    ['POST', (name: string) => service.createItem(name)],
    ['PATCH', (name: string) => service.renameItem(name)],
    ['PUT', (name: string) => service.replaceItem(name)],
  ])('%s sends the payload as JSON', async (method, send) => {
    const fetchMock = stubFetchHandler(() => Response.json({ id: 1, name: 'Grace' }))

    await send('Grace')

    const [request] = fetchMock.mock.calls[0] ?? []

    expect(request?.method).toBe(method)
    await expect(request?.json()).resolves.toEqual({ name: 'Grace' })
  })

  test('DELETE calls the url with its method', async () => {
    const fetchMock = stubFetchHandler(() => Response.json({ id: 1, name: 'Ada' }))

    await service.removeItem()

    expect(fetchMock.mock.calls[0]?.[0].method).toBe('DELETE')
  })

  test('rejects an answer that fails the schema', async () => {
    stubFetchHandler(() => Response.json({ id: 'one' }))

    await expect(service.getItem()).rejects.toBeInstanceOf(ZodError)
  })

  test('rejects a non-2xx answer with its status', async () => {
    stubFetchHandler(() => Response.json({ code: 'INTERNAL' }, { status: 500 }))

    await expect(service.getItem()).rejects.toMatchObject({
      response: { status: 500 },
    })
  })
})
