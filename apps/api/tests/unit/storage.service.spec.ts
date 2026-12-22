import { createServer } from 'node:http'
import { ConfigService } from '@nestjs/config'
import { afterAll, beforeAll, beforeEach, describe, expect, test, vi } from 'vitest'
import { z } from 'zod'
import { validateEnv, type AppEnv } from '@common/config'
import { StorageService } from '@common/storage'
import { TEST_ENV } from '@tests/support/setup/test-env'

const NOW = new Date('2026-12-22T10:00:00.000Z')

const UPLOAD = {
  key: 'tmp/0195d6c0-0000-7000-8000-000000000001',
  contentType: 'image/png',
  sizeMax: 1024,
  expiresInSeconds: 300,
}

const policySchema = z.object({
  expiration: z.iso.datetime(),
  conditions: z.array(z.unknown()),
})

describe('StorageService.signUpload', () => {
  const storage = new StorageService(
    new ConfigService<AppEnv, true>(validateEnv(TEST_ENV)),
  )

  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(NOW)
  })

  afterAll(() => {
    vi.useRealTimers()
    storage.onModuleDestroy()
  })

  test('posts to the bucket with the key and the type among the fields', async () => {
    const form = await storage.signUpload(UPLOAD)

    expect(form.url).toBe('http://localhost:8333/atrium')
    expect(form.fields).toMatchObject({
      key: UPLOAD.key,
      'Content-Type': UPLOAD.contentType,
    })
  })

  test('allows exactly that key and type, at most the size, for five minutes', async () => {
    const form = await storage.signUpload(UPLOAD)

    const policy = policySchema.parse(
      JSON.parse(Buffer.from(form.fields.Policy ?? '', 'base64').toString()),
    )

    expect(policy.expiration).toBe('2026-12-22T10:05:00Z')
    expect(policy.conditions).toEqual(
      expect.arrayContaining([
        ['content-length-range', 1, UPLOAD.sizeMax],
        { key: UPLOAD.key },
        { 'Content-Type': UPLOAD.contentType },
        { bucket: TEST_ENV.S3_BUCKET },
      ]),
    )
  })
})

describe('StorageService.signDownload', () => {
  const storage = new StorageService(
    new ConfigService<AppEnv, true>(validateEnv(TEST_ENV)),
  )

  const download = {
    key: 'workspaces/w/0195d6c0-0000-7000-8000-000000000002',
    contentType: 'application/pdf',
    contentDisposition: 'attachment',
    cacheControl: 'private, max-age=3600',
    signedAt: NOW,
    expiresInSeconds: 7200,
  }

  afterAll(() => {
    storage.onModuleDestroy()
  })

  test('signs a GET of the object as of the given time', async () => {
    const url = new URL(await storage.signDownload(download))

    expect(url.pathname).toBe(`/atrium/${download.key}`)
    expect(Object.fromEntries(url.searchParams)).toMatchObject({
      'X-Amz-Date': '20261222T100000Z',
      'X-Amz-Expires': '7200',
      'response-content-type': 'application/pdf',
      'response-content-disposition': 'attachment',
      'response-cache-control': 'private, max-age=3600',
    })
  })

  test('gives the same URL for the same time', async () => {
    const first = await storage.signDownload(download)

    await expect(storage.signDownload(download)).resolves.toBe(first)
  })
})

describe('StorageService.removeObjects', () => {
  const requests: string[] = []

  let answer = ''

  const server = createServer((request, response) => {
    let body = ''

    request.on('data', (chunk: Buffer) => {
      body += chunk.toString()
    })
    request.on('end', () => {
      requests.push(body)
      response.writeHead(200, { 'content-type': 'application/xml' })
      response.end(`<DeleteResult>${answer}</DeleteResult>`)
    })
  })

  let storage: StorageService

  beforeAll(async () => {
    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve))

    const address = server.address()
    const port = typeof address === 'object' ? address?.port : address
    const env = validateEnv({
      ...TEST_ENV,
      S3_ENDPOINT: `http://127.0.0.1:${port}`,
    })

    storage = new StorageService(new ConfigService<AppEnv, true>(env))
  })

  beforeEach(() => {
    requests.length = 0
    answer = ''
  })

  afterAll(() => {
    storage.onModuleDestroy()
    server.close()
  })

  test('deletes the keys in one quiet call', async () => {
    await expect(storage.removeObjects(['a', 'b'])).resolves.toEqual([])

    expect(requests).toHaveLength(1)
    expect(requests[0]).toContain('<Key>a</Key>')
    expect(requests[0]).toContain('<Key>b</Key>')
    expect(requests[0]).toContain('<Quiet>true</Quiet>')
  })

  test('answers the keys a successful answer reports as failed', async () => {
    answer = '<Error><Key>b</Key><Code>AccessDenied</Code></Error>'

    await expect(storage.removeObjects(['a', 'b'])).resolves.toEqual(['b'])
  })

  test('asks nothing for no keys', async () => {
    await expect(storage.removeObjects([])).resolves.toEqual([])
    expect(requests).toEqual([])
  })
})
