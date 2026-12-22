import { ConfigService } from '@nestjs/config'
import { afterAll, describe, expect, test, vi } from 'vitest'
import { validateEnv, type AppEnv } from '@common/config'
import { StorageService, toTemporaryKey } from '@common/storage'

const CONTENT = new TextEncoder().encode('a file of Atrium')

const OTHER_CONTENT = new TextEncoder().encode('another file')

const CONTENT_TYPE = 'text/plain'

const WRONG_SECRET_ACCESS_KEY = 'wrong-secret-access-key'

const UNREACHABLE_STORAGE_URL = 'http://localhost:1'

function createStorageService(
  overrides: Record<string, string> = {},
): StorageService {
  const env = validateEnv({ ...process.env, ...overrides })

  return new StorageService(new ConfigService<AppEnv, true>(env))
}

describe('StorageService on a real storage', () => {
  const storage = createStorageService()

  afterAll(() => {
    storage.onModuleDestroy()
  })

  test('reads back the object it has put, until it is removed', async () => {
    const key = toTemporaryKey()

    await storage.putObject(key, CONTENT, CONTENT_TYPE)

    await expect(storage.readObject(key)).resolves.toEqual({
      body: CONTENT,
      contentType: CONTENT_TYPE,
    })

    await storage.removeObject(key)

    await expect(storage.readObject(key)).resolves.toBeNull()
  })

  test('reads a key that was never written as null', async () => {
    await expect(storage.readObject(toTemporaryKey())).resolves.toBeNull()
  })

  test('removes a missing object without an error', async () => {
    await expect(storage.removeObject(toTemporaryKey())).resolves.toBeUndefined()
  })

  test('tells the size and the tag of an object, or null for a missing one', async () => {
    const key = toTemporaryKey()

    await storage.putObject(key, CONTENT, CONTENT_TYPE)

    await expect(storage.findObjectInfo(key)).resolves.toEqual({
      size: CONTENT.length,
      etag: expect.any(String),
    })
    await expect(storage.findObjectInfo(toTemporaryKey())).resolves.toBeNull()

    await storage.removeObject(key)
  })

  test('reads the first bytes of the object it saw, not of a later one', async () => {
    const key = toTemporaryKey()

    await storage.putObject(key, CONTENT, CONTENT_TYPE)

    const info = await storage.findObjectInfo(key)
    const etag = info?.etag ?? ''

    await expect(storage.readObjectStart(key, 6, etag)).resolves.toEqual(
      CONTENT.slice(0, 6),
    )

    await storage.putObject(key, OTHER_CONTENT, CONTENT_TYPE)

    await expect(storage.readObjectStart(key, 6, etag)).resolves.toBeNull()

    await storage.removeObject(key)
  })

  test('copies the object it saw with the type given, and no later one', async () => {
    const source = toTemporaryKey()
    const target = toTemporaryKey()

    await storage.putObject(source, CONTENT, CONTENT_TYPE)

    const info = await storage.findObjectInfo(source)
    const copy = {
      sourceKey: source,
      targetKey: target,
      etag: info?.etag ?? '',
      contentType: 'text/csv',
    }

    await expect(storage.copyObject(copy)).resolves.toBe(true)
    await expect(storage.readObject(target)).resolves.toEqual({
      body: CONTENT,
      contentType: 'text/csv',
    })

    await storage.removeObject(target)
    await storage.putObject(source, OTHER_CONTENT, CONTENT_TYPE)

    await expect(storage.copyObject(copy)).resolves.toBe(false)
    await expect(storage.readObject(target)).resolves.toBeNull()

    await storage.removeObject(source)
    await expect(storage.copyObject(copy)).resolves.toBe(false)
  })

  function signNow(key: string, expiresInSeconds: number) {
    return storage.signDownload({
      key,
      contentType: 'application/pdf',
      contentDisposition: 'attachment; filename="report.pdf"',
      cacheControl: 'private, max-age=3600, immutable',
      signedAt: new Date(),
      expiresInSeconds,
    })
  }

  test('opens an object by a signed link with the headers asked for', async () => {
    const key = toTemporaryKey()

    await storage.putObject(key, CONTENT, CONTENT_TYPE)

    const response = await fetch(await signNow(key, 60))
    const unsigned = await fetch((await signNow(key, 60)).split('?')[0] ?? '')

    expect(response.status).toBe(200)
    expect(new Uint8Array(await response.arrayBuffer())).toEqual(CONTENT)
    expect(Object.fromEntries(response.headers)).toMatchObject({
      'content-type': 'application/pdf',
      'content-disposition': 'attachment; filename="report.pdf"',
      'cache-control': 'private, max-age=3600, immutable',
    })
    expect(unsigned.status).toBe(403)

    await storage.removeObject(key)
  })

  test('refuses a link after it expired', async () => {
    const key = toTemporaryKey()

    await storage.putObject(key, CONTENT, CONTENT_TYPE)

    const url = await signNow(key, 3)

    const opened = await fetch(url)

    expect(opened.status).toBe(200)
    await vi.waitFor(
      async () => {
        const { status } = await fetch(url)

        expect(status).toBe(403)
      },
      { timeout: 10_000, interval: 250 },
    )

    await storage.removeObject(key)
  })

  test('removes many objects at once, a missing one among them', async () => {
    const keys = [toTemporaryKey(), toTemporaryKey()]

    for (const key of keys) await storage.putObject(key, CONTENT, CONTENT_TYPE)

    await expect(
      storage.removeObjects([...keys, toTemporaryKey()]),
    ).resolves.toEqual([])

    for (const key of keys) {
      await expect(storage.findObjectInfo(key)).resolves.toBeNull()
    }
  })

  test('names the failed action and keeps nothing of the SDK error', async () => {
    const stranger = createStorageService({
      S3_SECRET_ACCESS_KEY: WRONG_SECRET_ACCESS_KEY,
    })

    const error: unknown = await stranger
      .putObject(toTemporaryKey(), CONTENT, CONTENT_TYPE)
      .catch((reason: unknown) => reason)

    stranger.onModuleDestroy()

    expect(error).toEqual(new Error('Storage put failed: SignatureDoesNotMatch'))
    expect(Object.keys(Object(error))).toEqual([])
  })

  test.each([
    ['read', (broken: StorageService) => broken.readObject(toTemporaryKey())],
    ['remove', (broken: StorageService) => broken.removeObject(toTemporaryKey())],
  ])('rejects a %s from a storage that does not answer', async (action, run) => {
    const broken = createStorageService({
      S3_ENDPOINT: UNREACHABLE_STORAGE_URL,
    })

    await expect(run(broken)).rejects.toThrow(`Storage ${action} failed: `)

    broken.onModuleDestroy()
  })
})
