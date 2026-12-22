import type { StorageService, UploadForm } from '@common/storage'

interface FakeObject {
  body: Uint8Array
  contentType: string
  etag: string
}

export const FAKE_STORAGE_URL = 'http://storage.test/atrium'

const objects = new Map<string, FakeObject>()

let version = 0

function put(key: string, body: Uint8Array, contentType: string) {
  version += 1
  objects.set(key, { body, contentType, etag: `"${version}"` })
}

function seenObject(key: string, etag: string) {
  const object = objects.get(key)

  return object?.etag === etag ? object : null
}

export const fakeStorage = {
  putObject: (key: string, body: Uint8Array, contentType: string) => {
    put(key, body, contentType)

    return Promise.resolve()
  },
  signUpload: (upload: Parameters<StorageService['signUpload']>[0]) => {
    const { key, contentType } = upload

    const form: UploadForm = {
      url: FAKE_STORAGE_URL,
      fields: { key, 'Content-Type': contentType },
    }

    return Promise.resolve(form)
  },
  findObjectInfo: (key: string) => {
    const object = objects.get(key)

    const info = object ? { size: object.body.length, etag: object.etag } : null

    return Promise.resolve(info)
  },
  readObject: (key: string) => Promise.resolve(objects.get(key) ?? null),
  readObjectStart: (key: string, length: number, etag: string) => {
    const head = seenObject(key, etag)?.body.subarray(0, length) ?? null

    return Promise.resolve(head)
  },
  copyObject: (copy: Parameters<StorageService['copyObject']>[0]) => {
    const { sourceKey, targetKey, etag, contentType } = copy

    const source = seenObject(sourceKey, etag)

    if (source) put(targetKey, source.body, contentType)

    return Promise.resolve(source !== null)
  },
  removeObject: (key: string) => {
    objects.delete(key)

    return Promise.resolve()
  },
  keys: () => [...objects.keys()],
  reset: () => objects.clear(),
}
