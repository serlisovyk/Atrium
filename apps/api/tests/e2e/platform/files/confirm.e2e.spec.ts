import sharp from 'sharp'
import { afterAll, beforeAll, beforeEach, describe, expect, test, vi } from 'vitest'
import { fileResponseSchema } from '@atrium/shared'
import {
  createTestApp,
  resetFakeRateLimits,
  type TestApp,
} from '@tests/support/app/create-test-app'
import { TEAM_SLUG, UNKNOWN_ID } from '@tests/support/constants'
import {
  HTML_BYTES,
  PDF_BYTES,
  startUpload,
  toDeclaredFile,
} from '@tests/support/domain/files'
import { db, resetFakePrisma } from '@tests/support/fake-prisma'
import { createImage, createPhotoWithPlace } from '@tests/support/fakes/build-image'
import { fakeStorage } from '@tests/support/fakes/fake-storage'
import { API_ROUTES } from '@tests/support/http/api-routes'
import { errorCodeOf } from '@tests/support/http/error-code'
import { seedTeam } from '@tests/support/seed/workspaces'

const HOUR = 60 * 60 * 1000

let harness: TestApp
let team: ReturnType<typeof seedTeam>
let userId: string

beforeAll(async () => {
  harness = await createTestApp()
})

beforeEach(() => {
  resetFakePrisma()
  resetFakeRateLimits()
  fakeStorage.reset()
  team = seedTeam()
  userId = team.users.member.id
})

afterAll(() => harness.app.close())

const workspaceFiles = () => API_ROUTES.workspace(TEAM_SLUG)

async function upload(body: Buffer, mime: string, declared = body.length) {
  const file = { ...toDeclaredFile(body, mime), size: declared }

  const { file: created, upload: form } = await startUpload(
    harness.api.as(userId),
    workspaceFiles().files,
    file,
  )
  const key = form.fields.key ?? ''

  await fakeStorage.putObject(key, body, mime)

  return { id: created.id, key }
}

function changeFiles(fields: object) {
  for (const file of db.files) Object.assign(file, fields)
}

function confirm(id: string, caller = userId) {
  return harness.api.as(caller).post(workspaceFiles().fileConfirm(id))
}

describe('POST /api/v1/workspaces/:slug/files/:id/confirm', () => {
  test('moves a document to its permanent key and answers it ready', async () => {
    const { id, key } = await upload(PDF_BYTES, 'application/pdf')

    const response = await confirm(id)

    const permanentKey = `workspaces/${team.teamId}/${key.slice('tmp/'.length)}`

    expect(response.status).toBe(200)
    expect(fileResponseSchema.parse(response.body).file).toMatchObject({
      id,
      status: 'ready',
      mime: 'application/pdf',
      size: PDF_BYTES.length,
    })
    expect(fakeStorage.keys()).toEqual([permanentKey])
    expect(db.files).toEqual([
      expect.objectContaining({ key: permanentKey, claimedAt: null }),
    ])
  })

  test('re-encodes an image and keeps its new type and size', async () => {
    const photo = await createPhotoWithPlace()
    const { id } = await upload(photo, 'image/jpeg')

    const response = await confirm(id)

    const { file } = fileResponseSchema.parse(response.body)
    const [key = ''] = fakeStorage.keys()
    const object = await fakeStorage.readObject(key)

    expect(file).toMatchObject({ mime: 'image/webp', size: object?.body.length })
    await expect(sharp(object?.body).metadata()).resolves.not.toHaveProperty('exif')
  })

  test.each([
    [1200, 600, 480, 240],
    [300, 200, 300, 200],
  ])(
    'makes a preview of a %i×%i picture, never enlarged',
    async (width, height, previewWidth, previewHeight) => {
      const picture = await createImage({ width, height })
      const { id } = await upload(picture, 'image/png')

      await confirm(id)

      const [confirmedFile] = db.files
      const preview = await fakeStorage.readObject(confirmedFile?.previewKey ?? '')

      expect(confirmedFile?.previewKey).toBe(`${confirmedFile?.key}-preview`)
      await expect(sharp(preview?.body).metadata()).resolves.toMatchObject({
        format: 'webp',
        width: previewWidth,
        height: previewHeight,
      })
    },
  )

  test('makes no preview of a document', async () => {
    const { id } = await upload(PDF_BYTES, 'application/pdf')

    await confirm(id)

    expect(db.files).toEqual([expect.objectContaining({ previewKey: null })])
    expect(fakeStorage.keys()).toHaveLength(1)
  })

  test.each([
    ['HTML named an image', HTML_BYTES, 'image/png', 'FILE_TYPE_MISMATCH'],
    ['HTML named a PDF', HTML_BYTES, 'application/pdf', 'FILE_TYPE_MISMATCH'],
    [
      'a broken image',
      Buffer.from('89504e470d0a1a0a0000000d49484452', 'hex'),
      'image/png',
      'FILE_IMAGE_INVALID',
    ],
  ])('answers 422 to %s and removes it', async (_, body, mime, code) => {
    const { id } = await upload(body, mime)

    const response = await confirm(id)

    expect(response.status).toBe(422)
    expect(errorCodeOf(response)).toBe(code)
    expect(fakeStorage.keys()).toEqual([])
    expect(db.files).toEqual([])
    expect((await confirm(id)).status).toBe(404)
  })

  test('removes the permanent object an earlier attempt left too', async () => {
    const { id, key } = await upload(HTML_BYTES, 'application/pdf')
    const permanentKey = `workspaces/${team.teamId}/${key.slice('tmp/'.length)}`
    await fakeStorage.putObject(permanentKey, PDF_BYTES, 'application/pdf')
    changeFiles({ mime: 'image/png' })
    await fakeStorage.putObject(`${permanentKey}-preview`, PDF_BYTES, 'image/webp')

    await confirm(id)

    expect(fakeStorage.keys()).toEqual([])
    expect(db.files).toEqual([])
  })

  test.each([
    ['larger', 4],
    ['smaller', PDF_BYTES.length + 1],
  ])('answers 422 to a file %s than declared', async (_, declared) => {
    const { id } = await upload(PDF_BYTES, 'application/pdf', declared)

    const response = await confirm(id)

    expect(errorCodeOf(response)).toBe('FILE_SIZE_MISMATCH')
    expect(fakeStorage.keys()).toEqual([])
    expect(db.files).toEqual([])
  })

  test('answers 422 to an empty object', async () => {
    const { id, key } = await upload(PDF_BYTES, 'application/pdf')
    await fakeStorage.putObject(key, new Uint8Array(), 'application/pdf')

    const response = await confirm(id)

    expect(errorCodeOf(response)).toBe('FILE_SIZE_MISMATCH')
  })

  test('keeps the file while the storage has no object', async () => {
    const { id, key } = await upload(PDF_BYTES, 'application/pdf')
    await fakeStorage.removeObject(key)

    const response = await confirm(id)

    expect(response.status).toBe(422)
    expect(errorCodeOf(response)).toBe('FILE_NOT_UPLOADED')
    expect(db.files).toHaveLength(1)

    await fakeStorage.putObject(key, PDF_BYTES, 'application/pdf')

    expect((await confirm(id)).status).toBe(200)
  })

  test('answers a repeated confirmation with the same file', async () => {
    const { id } = await upload(PDF_BYTES, 'application/pdf')
    const first = await confirm(id)

    const second = await confirm(id)

    expect(second.status).toBe(200)
    expect(second.body).toEqual(first.body)
    expect(fakeStorage.keys()).toHaveLength(1)
  })

  test('processes a file once for two confirmations at a time', async () => {
    const { id } = await upload(PDF_BYTES, 'application/pdf')
    const copy = vi.spyOn(fakeStorage, 'copyObject')

    const responses = await Promise.all([confirm(id), confirm(id)])

    const statuses = responses.map(({ status }) => status)

    expect(statuses).toContain(200)
    expect(statuses.every((status) => status === 200 || status === 409)).toBe(true)
    expect(copy).toHaveBeenCalledTimes(1)

    copy.mockRestore()
  })

  test('answers 409 while another confirmation is at work', async () => {
    const { id } = await upload(PDF_BYTES, 'application/pdf')
    changeFiles({ claimedAt: new Date() })

    const response = await confirm(id)

    expect(response.status).toBe(409)
    expect(errorCodeOf(response)).toBe('FILE_CONFIRMATION_RUNNING')
  })

  test('takes over a claim left by a dead process', async () => {
    const { id } = await upload(PDF_BYTES, 'application/pdf')
    changeFiles({ claimedAt: new Date(Date.now() - HOUR) })

    expect((await confirm(id)).status).toBe(200)
  })

  test('drops the claim when the storage fails, so a retry works', async () => {
    const { id } = await upload(PDF_BYTES, 'application/pdf')
    const copy = vi
      .spyOn(fakeStorage, 'copyObject')
      .mockRejectedValueOnce(new Error('Storage copy failed: Timeout'))

    const failed = await confirm(id)

    expect(failed.status).toBe(500)
    expect((await confirm(id)).status).toBe(200)

    copy.mockRestore()
  })

  test('answers ready although the temporary object cannot be removed', async () => {
    const { id } = await upload(PDF_BYTES, 'application/pdf')
    const remove = vi
      .spyOn(fakeStorage, 'removeObject')
      .mockRejectedValueOnce(new Error('Storage remove failed: Timeout'))

    expect((await confirm(id)).status).toBe(200)

    remove.mockRestore()
  })

  test('answers 404 to an upload older than a day', async () => {
    const { id } = await upload(PDF_BYTES, 'application/pdf')
    changeFiles({ createdAt: new Date(Date.now() - 25 * HOUR) })

    expect((await confirm(id)).status).toBe(404)
  })

  test('answers 404 to another member, another workspace and the account path', async () => {
    const { id } = await upload(PDF_BYTES, 'application/pdf')
    const other = seedTeam('other')

    const ofColleague = await confirm(id, team.users.owner.id)
    const ofStranger = await confirm(id, other.users.owner.id)
    const elsewhere = await harness.api
      .as(userId)
      .post(API_ROUTES.workspace('other').fileConfirm(id))
    const asAccount = await harness.api.as(userId).post(API_ROUTES.files.confirm(id))

    expect(
      [ofColleague, ofStranger, elsewhere, asAccount].map(({ status }) => status),
    ).toEqual([404, 404, 404, 404])
    expect(db.files).toEqual([expect.objectContaining({ status: 'pending' })])
  })

  test('confirms the attachment of a guest', async () => {
    userId = team.users.guest.id

    const { id } = await upload(PDF_BYTES, 'application/pdf')

    expect((await confirm(id)).status).toBe(200)
  })

  test('confirms the picture of a text of a guest, with no preview', async () => {
    userId = team.users.guest.id
    const body = await createImage()
    const { file, upload: form } = await startUpload(
      harness.api.as(userId),
      workspaceFiles().files,
      { ...toDeclaredFile(body, 'image/png'), purpose: 'text_image' },
    )
    await fakeStorage.putObject(form.fields.key ?? '', body, 'image/png')

    const response = await confirm(file.id)

    expect(response.status).toBe(200)
    expect(fileResponseSchema.parse(response.body).file).toMatchObject({
      purpose: 'text_image',
      status: 'ready',
      mime: 'image/webp',
    })
    expect(db.files[0]?.previewKey).toBeNull()
  })

  test('answers 403 for the icon of an uploader who became a guest', async () => {
    const { id } = await upload(PDF_BYTES, 'application/pdf')
    changeFiles({ purpose: 'workspace_icon' })
    const membership = db.memberships.find((row) => row.userId === userId)
    Object.assign(membership ?? {}, { role: 'guest' })

    expect((await confirm(id)).status).toBe(403)
  })

  test('answers 400 for an id that is not a uuid and 404 for an unknown one', async () => {
    expect((await confirm('tmp')).status).toBe(400)
    expect((await confirm(UNKNOWN_ID)).status).toBe(404)
  })

  test('answers 401 without a token', async () => {
    const response = await harness.api.anonymous.post(
      workspaceFiles().fileConfirm(UNKNOWN_ID),
    )

    expect(response.status).toBe(401)
  })
})

describe('POST /api/v1/files/:id/confirm', () => {
  async function uploadAvatar() {
    const body = await createPhotoWithPlace()
    const file = {
      purpose: 'avatar',
      name: 'me.jpg',
      size: body.length,
      mime: 'image/jpeg',
    }

    const started = await startUpload(
      harness.api.as(userId),
      API_ROUTES.files.root,
      file,
    )
    await fakeStorage.putObject(started.upload.fields.key ?? '', body, file.mime)

    return started.file.id
  }

  test('puts the file of an account under users/', async () => {
    const id = await uploadAvatar()

    const response = await harness.api.as(userId).post(API_ROUTES.files.confirm(id))

    expect(response.status).toBe(200)
    expect(fakeStorage.keys()).toEqual([
      expect.stringMatching(new RegExp(`^users/${userId}/`)),
    ])
  })

  test('answers 404 to another user and on a workspace path', async () => {
    const id = await uploadAvatar()

    const ofOther = await harness.api
      .as(team.users.owner.id)
      .post(API_ROUTES.files.confirm(id))
    const onWorkspace = await confirm(id)

    expect([ofOther.status, onWorkspace.status]).toEqual([404, 404])
  })
})
