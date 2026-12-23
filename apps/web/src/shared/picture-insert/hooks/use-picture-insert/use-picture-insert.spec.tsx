import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { useState } from 'react'
import { afterEach, describe, expect, test, vi } from 'vitest'
import { PictureWorkspaceContext } from '@shared/markdown'
import { errorResponse } from '@shared/testing/error-response'
import { stubFetchHandler } from '@shared/testing/stub-fetch-handler'
import { stubXhr } from '@shared/testing/stub-xhr'
import { PictureInsertStatus } from '../../components'
import { usePictureInsert } from './use-picture-insert'

const FILE_IDS = [
  '0195d6c0-0000-7000-8000-000000000001',
  '0195d6c0-0000-7000-8000-000000000002',
]

function stubFilesApi() {
  let started = 0

  return stubFetchHandler((request) => {
    const { pathname } = new URL(request.url)

    const isConfirm = pathname.endsWith('/confirm')
    const id = isConfirm
      ? (pathname.split('/').at(-2) ?? '')
      : (FILE_IDS[started++] ?? '')

    const file = {
      id,
      purpose: 'text_image',
      name: 'a.png',
      mime: 'image/png',
      size: 3,
      status: isConfirm ? 'ready' : 'pending',
      createdAt: '2026-12-23T10:00:00.000Z',
    }

    if (isConfirm) return Response.json({ file })

    return Response.json({
      file,
      upload: { url: 'http://storage.test/atrium', fields: { key: 'tmp/x' } },
    })
  })
}

function Harness() {
  const [value, setValue] = useState('')

  const pictures = usePictureInsert()

  return (
    <>
      <textarea
        aria-label="text"
        value={value}
        onChange={(event) => setValue(event.target.value)}
        onPaste={pictures.handlePaste}
        onDragOverCapture={pictures.handleDragOver}
        onDropCapture={pictures.handleDrop}
      />
      <PictureInsertStatus
        isUploading={pictures.isUploading}
        failures={pictures.failures}
      />
    </>
  )
}

function renderHarness(slug: string | null = 'ada-lab') {
  const xhrs = stubXhr()
  const fetchMock = stubFilesApi()

  const view = render(
    <PictureWorkspaceContext value={slug}>
      <Harness />
    </PictureWorkspaceContext>,
  )

  const field = screen.getByRole<HTMLTextAreaElement>('textbox')

  return { ...view, field, xhrs, fetchMock }
}

function makeFile(name: string, type = 'image/png') {
  return new File(['abc'], name, { type })
}

function paste(field: HTMLElement, files: File[], text = '') {
  return fireEvent.paste(field, {
    clipboardData: { files, getData: () => text },
  })
}

function toDataTransfer(files: File[]) {
  const items = files.map(({ type }) => ({ kind: 'file', type }))

  return { types: ['Files'], files, items, dropEffect: 'none' }
}

function type(field: HTMLElement, value: string) {
  fireEvent.change(field, { target: { value } })
}

async function finishUpload(xhrs: ReturnType<typeof stubXhr>, index = 0) {
  await waitFor(() => expect(xhrs.length).toBeGreaterThan(index))
  await act(async () => {
    xhrs[index]?.respond(204)
    await Promise.resolve()
  })
}

const PLACEHOLDER = /^!\[Завантаження a\.png…\]\(atrium-upload:[a-z0-9]+\)$/

describe('usePictureInsert', () => {
  afterEach(() => vi.restoreAllMocks())

  test('puts a placeholder at the cursor, then the picture in its place', async () => {
    const { field, xhrs, fetchMock } = renderHarness()

    type(field, 'ab')
    field.setSelectionRange(1, 1)

    const isDefault = paste(field, [makeFile('a.png')])

    expect(isDefault).toBe(false)
    expect(field.value.slice(1, -1)).toMatch(PLACEHOLDER)
    expect(field.selectionStart).toBe(field.value.length - 1)
    expect(screen.getByRole('status')).toHaveTextContent('Завантажуються картинки')

    await finishUpload(xhrs)

    await waitFor(() => {
      expect(field.value).toBe(`a![a.png](atrium-file:${FILE_IDS[0]})b`)
    })
    expect(screen.queryByRole('status')).toBeNull()

    const [request] = fetchMock.mock.calls[0] ?? []

    expect(await request?.clone().json()).toMatchObject({ purpose: 'text_image' })
  })

  test('keeps what was typed during the upload', async () => {
    const { field, xhrs } = renderHarness()

    paste(field, [makeFile('a.png')])
    type(field, `start ${field.value} end`)
    field.setSelectionRange(2, 2)

    await finishUpload(xhrs)

    await waitFor(() => {
      expect(field.value).toBe(`start ![a.png](atrium-file:${FILE_IDS[0]}) end`)
    })
    expect(field.selectionStart).toBe(2)
  })

  test('takes no picture for a placeholder the person removed', async () => {
    const { field, xhrs } = renderHarness()

    paste(field, [makeFile('a.png')])
    type(field, 'nothing')

    await finishUpload(xhrs)

    await waitFor(() => expect(screen.queryByRole('status')).toBeNull())
    expect(field).toHaveValue('nothing')
  })

  test('uploads several pictures, one line each', async () => {
    const { field, xhrs } = renderHarness()

    paste(field, [makeFile('a.png'), makeFile('b.png')])

    expect(field.value.split('\n')).toHaveLength(2)

    await finishUpload(xhrs, 1)
    await finishUpload(xhrs, 0)

    await waitFor(() => expect(field.value).not.toContain('atrium-upload'))
    expect(field.value).toMatch(
      /^!\[a\.png\]\(atrium-file:[^)]+\)\n!\[b\.png\]\(atrium-file:[^)]+\)$/,
    )
  })

  test('removes the placeholder of a failed upload and says why', async () => {
    const { field, xhrs } = renderHarness()

    paste(field, [makeFile('a.png')])
    await waitFor(() => expect(xhrs).toHaveLength(1))
    await act(async () => {
      xhrs[0]?.respond(500)
      await Promise.resolve()
    })

    expect(await screen.findByRole('alert')).toHaveTextContent(/^a\.png: \S/)
    expect(field).toHaveValue('')
  })

  test('says which type it does not take', async () => {
    const { field } = renderHarness()

    paste(field, [makeFile('a.gif', 'image/gif')])

    expect(await screen.findByRole('alert')).toHaveTextContent(/^a\.gif: /)
    expect(field).toHaveValue('')
  })

  test('shows the error of the API and clears it on the next insert', async () => {
    const { field, fetchMock } = renderHarness()

    fetchMock.mockImplementation(() =>
      Promise.resolve(errorResponse(500, 'INTERNAL')),
    )
    paste(field, [makeFile('a.png')])
    await screen.findByRole('alert')

    paste(field, [makeFile('b.png')])

    expect(screen.queryByText(/a\.png/)).toBeNull()
  })

  test('leaves a clipboard with text to the browser', () => {
    const { field } = renderHarness()

    expect(paste(field, [makeFile('a.png')], 'cells')).toBe(true)
    expect(paste(field, [], 'text')).toBe(true)
    expect(paste(field, [makeFile('a.pdf', 'application/pdf')])).toBe(true)
    expect(field).toHaveValue('')
  })

  test('leaves pictures to the browser outside a workspace', () => {
    const { field } = renderHarness(null)

    expect(paste(field, [makeFile('a.png')])).toBe(true)
  })

  test.each(['disabled', 'readOnly'] as const)(
    'takes no picture into a %s field',
    (state) => {
      const { field } = renderHarness()
      const dataTransfer = toDataTransfer([makeFile('a.png')])
      field[state] = true

      expect(paste(field, [makeFile('a.png')])).toBe(true)
      expect(fireEvent.dragOver(field, { dataTransfer })).toBe(true)
      expect(fireEvent.drop(field, { dataTransfer })).toBe(true)
      expect(field).toHaveValue('')
    },
  )

  test('takes dropped pictures and claims the event', async () => {
    const { field, xhrs } = renderHarness()
    const dataTransfer = toDataTransfer([makeFile('a.png')])

    expect(fireEvent.dragOver(field, { dataTransfer })).toBe(false)
    expect(dataTransfer.dropEffect).toBe('copy')
    expect(fireEvent.drop(field, { dataTransfer })).toBe(false)
    expect(field.value).toMatch(PLACEHOLDER)

    await finishUpload(xhrs)
  })

  test('leaves other dropped files alone', () => {
    const { field } = renderHarness()
    const dataTransfer = toDataTransfer([makeFile('a.pdf', 'application/pdf')])

    expect(fireEvent.dragOver(field, { dataTransfer })).toBe(true)
    expect(fireEvent.drop(field, { dataTransfer })).toBe(true)
    expect(field).toHaveValue('')
  })

  test('edits through the undo history while the field has the focus', async () => {
    const execCommand = vi.fn((command: string, _showUI?: boolean, value = '') => {
      const field = screen.getByRole<HTMLTextAreaElement>('textbox')

      field.setRangeText(
        command === 'delete' ? '' : value,
        field.selectionStart,
        field.selectionEnd,
        'end',
      )
      fireEvent.input(field)

      return true
    })
    Object.defineProperty(document, 'execCommand', {
      configurable: true,
      value: execCommand,
    })
    const { field, xhrs } = renderHarness()

    field.focus()
    paste(field, [makeFile('a.png')])
    await finishUpload(xhrs)

    await waitFor(() => {
      expect(field.value).toBe(`![a.png](atrium-file:${FILE_IDS[0]})`)
    })
    expect(execCommand).toHaveBeenCalledTimes(2)
    Reflect.deleteProperty(document, 'execCommand')
  })

  test('aborts the uploads when the field goes away', async () => {
    const { field, xhrs, unmount } = renderHarness()

    paste(field, [makeFile('a.png')])
    await waitFor(() => expect(xhrs).toHaveLength(1))
    unmount()

    expect(xhrs[0]?.abort).toHaveBeenCalled()
  })
})
