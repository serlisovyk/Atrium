import sharp from 'sharp'
import { describe, expect, test } from 'vitest'
import {
  matchesDeclaredType,
  reencodeImage,
} from '@modules/platform/files/files.utils'
import { HTML_BYTES } from '@tests/support/domain/files'
import {
  createImage,
  createPhotoWithPlace,
  createStripes,
} from '@tests/support/fakes/build-image'

const PDF = Buffer.from('%PDF-1.7\n1 0 obj\n')

const EXECUTABLE = Buffer.concat([Buffer.from('MZ'), Buffer.alloc(128)])

const CSV = Buffer.from('name;hours\nОлена;4\n')

describe('matchesDeclaredType', () => {
  test('takes a file whose signature is of the declared type', async () => {
    await expect(matchesDeclaredType(PDF, 'application/pdf')).resolves.toBe(true)
    await expect(
      matchesDeclaredType(await createImage(), 'image/png'),
    ).resolves.toBe(true)
  })

  test.each([
    ['HTML named an image', HTML_BYTES, 'image/png'],
    ['HTML named a PDF', HTML_BYTES, 'application/pdf'],
    ['an executable named a document', EXECUTABLE, 'application/pdf'],
    ['an executable named plain text', EXECUTABLE, 'text/plain'],
    ['a binary with no signature named text', Buffer.from([1, 0, 2]), 'text/csv'],
  ])('refuses %s', async (_, bytes, mime) => {
    await expect(matchesDeclaredType(bytes, mime)).resolves.toBe(false)
  })

  test.each([
    'BMW models\nX5',
    'MZ-80 notes about it',
    'BZhurov list',
    '<?xml version="1.0"?><a/>',
  ])('takes a text that starts like a binary file: %j', async (text) => {
    await expect(matchesDeclaredType(Buffer.from(text), 'text/plain')).resolves.toBe(
      true,
    )
  })

  test.each(['text/plain', 'text/csv', 'text/markdown', 'application/json'])(
    'takes a text as %s',
    async (mime) => {
      await expect(matchesDeclaredType(CSV, mime)).resolves.toBe(true)
    },
  )
})

function toBytes(text: string) {
  return Buffer.from(text, 'latin1')
}

function toBoxed(brand: string) {
  return toBytes(`\x00\x00\x00\x18ftyp${brand}\x00\x00\x00\x00${brand}isom`)
}

function toZipEntry(name: string, content: string) {
  const header = Buffer.alloc(30)
  header.writeUInt32LE(0x04034b50, 0)
  header.writeUInt32LE(content.length, 18)
  header.writeUInt32LE(content.length, 22)
  header.writeUInt16LE(name.length, 26)

  return Buffer.concat([header, toBytes(name), toBytes(content)])
}

function toOfficeFile(part: string, type: string) {
  const types = `<Types><Override PartName="${part}" ContentType="${type}.main+xml"/></Types>`

  return toZipEntry('[Content_Types].xml', types)
}

const OFFICE = 'application/vnd.openxmlformats-officedocument'

const OPEN_DOCUMENT = 'application/vnd.oasis.opendocument'

const SAMPLES: [string, Buffer][] = [
  ['application/zip', toZipEntry('notes.txt', 'notes')],
  ['application/x-7z-compressed', toBytes('7z\xbc\xaf\x27\x1c')],
  ['application/x-rar-compressed', toBytes('Rar!\x1a\x07\x01\x00')],
  ['application/gzip', toBytes('\x1f\x8b\x08')],
  ['video/mp4', toBoxed('isom')],
  ['video/quicktime', toBoxed('qt  ')],
  ['video/webm', toBytes('\x1a\x45\xdf\xa3\x87\x42\x82\x84webm')],
  ['audio/mpeg', toBytes('ID3\x03\x00\x00\x00\x00\x00\x00\xff\xfb\x90\x00')],
  ['audio/wav', toBytes('RIFF\x24\x00\x00\x00WAVEfmt ')],
  ['audio/ogg', toBytes(`OggS\x00\x02${'\x00'.repeat(20)}\x01\x13OpusHead`)],
  [
    `${OFFICE}.wordprocessingml.document`,
    toOfficeFile('/word/document.xml', `${OFFICE}.wordprocessingml.document`),
  ],
  [
    `${OFFICE}.spreadsheetml.sheet`,
    toOfficeFile('/xl/workbook.xml', `${OFFICE}.spreadsheetml.sheet`),
  ],
  [
    `${OFFICE}.presentationml.presentation`,
    toOfficeFile('/ppt/presentation.xml', `${OFFICE}.presentationml.presentation`),
  ],
  [`${OPEN_DOCUMENT}.text`, toZipEntry('mimetype', `${OPEN_DOCUMENT}.text`)],
  [
    `${OPEN_DOCUMENT}.spreadsheet`,
    toZipEntry('mimetype', `${OPEN_DOCUMENT}.spreadsheet`),
  ],
  [
    `${OPEN_DOCUMENT}.presentation`,
    toZipEntry('mimetype', `${OPEN_DOCUMENT}.presentation`),
  ],
]

describe('the signatures of attachments', () => {
  test.each(SAMPLES)('are recognised as %s', async (mime, bytes) => {
    const head = Buffer.concat([bytes, Buffer.alloc(64)])

    await expect(matchesDeclaredType(head, mime)).resolves.toBe(true)
  })

  test('take a text that starts with a byte order mark', async () => {
    const head = toBytes('\xef\xbb\xbfname;hours\n')

    await expect(matchesDeclaredType(head, 'text/csv')).resolves.toBe(true)
  })
})

describe('reencodeImage', () => {
  test('makes a webp turned upright and without EXIF', async () => {
    const image = await reencodeImage(await createPhotoWithPlace(), 'attachment')

    const metadata = await sharp(image ?? Buffer.alloc(0)).metadata()

    expect(metadata).toMatchObject({ format: 'webp', width: 20, height: 40 })
    expect(metadata.exif).toBeUndefined()
    expect(metadata.orientation).toBeUndefined()
  })

  test.each([
    ['avatar', 256],
    ['workspace_icon', 256],
    ['project_icon', 256],
  ] as const)('crops %s to a square of at most %d', async (purpose, side) => {
    const wide = await createImage({ width: 900, height: 600 })

    const image = await reencodeImage(wide, purpose)

    await expect(sharp(image ?? Buffer.alloc(0)).metadata()).resolves.toMatchObject({
      width: side,
      height: side,
    })
  })

  test.each([
    ['avatar', 'a smaller', 100, 40],
    ['avatar', 'a larger', 1200, 700],
    ['workspace_icon', 'a smaller', 100, 40],
    ['project_icon', 'a smaller', 100, 40],
  ] as const)(
    'makes the %s of %s image exactly 256 by 256',
    async (purpose, _, width, height) => {
      const source = await createImage({ width, height })

      const image = await reencodeImage(source, purpose)

      await expect(
        sharp(image ?? Buffer.alloc(0)).metadata(),
      ).resolves.toMatchObject({ format: 'webp', width: 256, height: 256 })
    },
  )

  test('crops an avatar around the centre', async () => {
    const image = await reencodeImage(await createStripes(), 'avatar')

    const { channels } = await sharp(image ?? Buffer.alloc(0)).stats()

    expect(channels.map(({ mean }) => Math.round(mean / 255))).toEqual([0, 0, 1])
  })

  test('keeps the proportions of an attachment within 4096', async () => {
    const wide = await createImage({ width: 5000, height: 1000 })

    const image = await reencodeImage(wide, 'attachment')

    await expect(sharp(image ?? Buffer.alloc(0)).metadata()).resolves.toMatchObject({
      width: 4096,
      height: 819,
    })
  })

  test.each([
    [5000, 1000, 4096, 819],
    [120, 80, 120, 80],
  ])(
    'keeps a picture of a text of %d by %d within 4096',
    async (width, height, keptWidth, keptHeight) => {
      const source = await createImage({ width, height })

      const image = await reencodeImage(source, 'text_image')

      await expect(
        sharp(image ?? Buffer.alloc(0)).metadata(),
      ).resolves.toMatchObject({ width: keptWidth, height: keptHeight })
    },
  )

  test('does not enlarge a small image', async () => {
    const image = await reencodeImage(await createImage(), 'attachment')

    await expect(sharp(image ?? Buffer.alloc(0)).metadata()).resolves.toMatchObject({
      width: 8,
      height: 6,
    })
  })

  test('refuses an image of too many pixels', async () => {
    const bomb = await createImage({ width: 8000, height: 7000 })

    await expect(reencodeImage(bomb, 'attachment')).resolves.toBeNull()
  })

  test('refuses a broken image', async () => {
    const image = await createImage({ width: 200, height: 200 })

    await expect(reencodeImage(image.subarray(0, 60), 'avatar')).resolves.toBeNull()
  })
})
