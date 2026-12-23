import { describe, expect, test } from 'vitest'
import { toFieldErrorCode } from '@/errors/utils'
import {
  createAccountFileRequestSchema,
  createFileUploadResponseSchema,
  createWorkspaceFileRequestSchema,
  fileLinksRequestSchema,
  fileLinksResponseSchema,
  fileParamsSchema,
  fileResponseSchema,
  setIconRequestSchema,
  workspaceFileParamsSchema,
} from './file.schemas'

const ID = '0195d6c0-0000-7000-8000-000000000001'

const MEGABYTE = 1024 * 1024

const AVATAR = {
  purpose: 'avatar',
  name: 'me.png',
  size: 1024,
  mime: 'image/png',
}

const ATTACHMENT = {
  purpose: 'attachment',
  name: 'report.pdf',
  size: 1024,
  mime: 'application/pdf',
}

const FILE = {
  id: ID,
  purpose: 'attachment',
  name: 'report.pdf',
  mime: 'application/pdf',
  size: 1024,
  status: 'pending',
  createdAt: '2026-12-22T10:00:00.000Z',
}

describe('createAccountFileRequestSchema', () => {
  test('accepts an avatar and trims its name', () => {
    expect(
      createAccountFileRequestSchema.parse({ ...AVATAR, name: '  me.png ' }),
    ).toEqual(AVATAR)
  })

  test.each(['image/png', 'image/jpeg', 'image/webp'])('accepts %s', (mime) => {
    expect(
      createAccountFileRequestSchema.safeParse({ ...AVATAR, mime }).success,
    ).toBe(true)
  })

  test.each([
    ['a purpose of a workspace', { purpose: 'attachment' }],
    ['SVG', { mime: 'image/svg+xml' }],
    ['GIF', { mime: 'image/gif' }],
    ['a document', { mime: 'application/pdf' }],
    ['an empty file', { size: 0 }],
    ['a fraction of a byte', { size: 1.5 }],
    ['more than 5 MiB', { size: 5 * MEGABYTE + 1 }],
    ['an empty name', { name: '   ' }],
    ['a name that is too long', { name: 'a'.repeat(256) }],
    ['a control character in the name', { name: 'me\r\n.png' }],
  ])('rejects %s', (_, change) => {
    expect(
      createAccountFileRequestSchema.safeParse({ ...AVATAR, ...change }).success,
    ).toBe(false)
  })

  test('blames the field that is wrong', () => {
    const { error } = createAccountFileRequestSchema.safeParse({
      ...AVATAR,
      mime: 'application/pdf',
      size: 6 * MEGABYTE,
    })

    const codes = error?.issues.map((issue) => [
      issue.path.join('.'),
      toFieldErrorCode(issue),
    ])

    expect(codes).toEqual([
      ['mime', 'INVALID'],
      ['size', 'TOO_LONG'],
    ])
  })
})

describe('createWorkspaceFileRequestSchema', () => {
  test.each(['workspace_icon', 'project_icon', 'text_image'])(
    'accepts an image as %s',
    (purpose) => {
      expect(
        createWorkspaceFileRequestSchema.safeParse({ ...AVATAR, purpose }).success,
      ).toBe(true)
    },
  )

  test.each([
    'application/pdf',
    'image/png',
    'text/plain',
    'text/csv',
    'text/markdown',
    'application/zip',
    'video/mp4',
  ])('accepts an attachment of %s', (mime) => {
    expect(
      createWorkspaceFileRequestSchema.safeParse({ ...ATTACHMENT, mime }).success,
    ).toBe(true)
  })

  test('accepts an attachment of 25 MiB', () => {
    expect(
      createWorkspaceFileRequestSchema.safeParse({
        ...ATTACHMENT,
        size: 25 * MEGABYTE,
      }).success,
    ).toBe(true)
  })

  test.each([
    ['an avatar', { purpose: 'avatar', mime: 'image/png' }],
    ['more than 25 MiB', { size: 25 * MEGABYTE + 1 }],
    ['HTML', { mime: 'text/html' }],
    ['SVG', { mime: 'image/svg+xml' }],
    ['an executable', { mime: 'application/x-msdownload' }],
    ['an unknown type', { mime: 'application/octet-stream' }],
    ['an icon that is not an image', { purpose: 'project_icon' }],
    ['a picture of a text that is not an image', { purpose: 'text_image' }],
    [
      'a picture of a text over 5 MiB',
      { purpose: 'text_image', mime: 'image/png', size: 5 * MEGABYTE + 1 },
    ],
  ])('rejects %s', (_, change) => {
    expect(
      createWorkspaceFileRequestSchema.safeParse({ ...ATTACHMENT, ...change })
        .success,
    ).toBe(false)
  })
})

describe('fileParamsSchema', () => {
  test('accepts a uuid and nothing else', () => {
    expect(fileParamsSchema.safeParse({ id: ID }).success).toBe(true)
    expect(fileParamsSchema.safeParse({ id: 'tmp' }).success).toBe(false)
  })

  test('takes the slug on a workspace path', () => {
    expect(workspaceFileParamsSchema.parse({ slug: 'team', id: ID })).toEqual({
      slug: 'team',
      id: ID,
    })
  })
})

describe('fileResponseSchema', () => {
  test('keeps no key and no URL', () => {
    const file = { ...FILE, key: 'tmp/x', url: 'https://storage/x' }

    expect(fileResponseSchema.parse({ file })).toEqual({ file: FILE })
  })
})

describe('createFileUploadResponseSchema', () => {
  test('holds the file and the form of the storage', () => {
    const response = {
      file: FILE,
      upload: { url: 'http://localhost:8333/atrium', fields: { key: 'tmp/x' } },
    }

    expect(createFileUploadResponseSchema.parse(response)).toEqual(response)
  })
})

describe('fileLinksRequestSchema', () => {
  const ids = (count: number) =>
    Array.from({ length: count }, () => crypto.randomUUID())

  test.each([1, 100])('takes %i ids', (count) => {
    const result = fileLinksRequestSchema.safeParse({ ids: ids(count) })

    expect(result.success).toBe(true)
  })

  test.each([
    ['no ids', {}],
    ['an empty list', { ids: [] }],
    ['101 ids', { ids: ids(101) }],
    ['a value that is not a uuid', { ids: [ID, 'tmp'] }],
  ])('rejects %s', (_, body) => {
    expect(fileLinksRequestSchema.safeParse(body).success).toBe(false)
  })
})

describe('fileLinksResponseSchema', () => {
  test('keeps the id, the URL and when it stops, not the key', () => {
    const link = {
      id: ID,
      url: 'http://localhost:8333/atrium/workspaces/w/a?X-Amz-Signature=1',
      expiresAt: '2026-12-22T12:00:00.000Z',
    }

    const parsed = fileLinksResponseSchema.parse({
      links: [{ ...link, key: 'workspaces/w/a' }],
    })

    expect(parsed).toEqual({ links: [link] })
  })
})

describe('setIconRequestSchema', () => {
  test('takes the id of a file and nothing else', () => {
    expect(setIconRequestSchema.parse({ fileId: ID, name: 'x' })).toEqual({
      fileId: ID,
    })
  })

  test.each([{}, { fileId: 'icon' }])('rejects %j', (body) => {
    expect(setIconRequestSchema.safeParse(body).success).toBe(false)
  })
})
