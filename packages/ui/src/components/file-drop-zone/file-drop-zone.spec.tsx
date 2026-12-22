import { createEvent, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, test, vi } from 'vitest'
import type { FileDropZoneProps } from '../../types'
import { FileDropZone } from './file-drop-zone'

const LABELS = {
  wrongType: 'Only images are allowed',
  tooLarge: 'The file is over 1 KB',
  progress: 'Uploading',
}

const MAX_SIZE = 1024

const ZONE_NAME = 'Choose a file PNG or JPEG, up to 1 KB'

function makeFile(name: string, type: string, size = 10) {
  return new File([new Uint8Array(size)], name, { type })
}

function renderZone(props: Partial<FileDropZoneProps> = {}) {
  const onFile = vi.fn()

  render(
    <FileDropZone
      label="Choose a file"
      description="PNG or JPEG, up to 1 KB"
      labels={LABELS}
      accept="image/*"
      maxSize={MAX_SIZE}
      onFile={onFile}
      {...props}
    />,
  )

  return { onFile, zone: screen.getByRole('button', { name: ZONE_NAME }) }
}

function drop(zone: HTMLElement, files: File[]) {
  fireEvent.drop(zone, { dataTransfer: { files } })
}

function getInput() {
  return document.querySelector<HTMLInputElement>('input[type="file"]')
}

describe('FileDropZone', () => {
  afterEach(() => vi.restoreAllMocks())

  test('is a button named by its visible text, the title first', () => {
    const { zone } = renderZone()

    expect(zone).toHaveAttribute('type', 'button')
    expect(zone).toHaveAccessibleName(ZONE_NAME)
    expect(zone).toHaveTextContent(ZONE_NAME)
    expect(zone).not.toHaveAttribute('aria-labelledby')
    expect(zone).not.toHaveAttribute('aria-describedby')
  })

  test('can be focused and opens the file picker on activation', () => {
    const click = vi.spyOn(HTMLInputElement.prototype, 'click')
    const { zone } = renderZone()

    zone.focus()
    fireEvent.click(zone)

    expect(zone).toHaveFocus()
    expect(click).toHaveBeenCalledTimes(1)
  })

  test('hands the file out when it fits', () => {
    const { onFile, zone } = renderZone()
    const file = makeFile('a.png', 'image/png')

    drop(zone, [file])

    expect(onFile).toHaveBeenCalledExactlyOnceWith(file)
    expect(screen.queryByRole('alert')).toBeNull()
  })

  test('takes the first file of several', () => {
    const { onFile, zone } = renderZone()
    const first = makeFile('a.png', 'image/png')

    drop(zone, [first, makeFile('b.png', 'image/png')])

    expect(onFile).toHaveBeenCalledExactlyOnceWith(first)
  })

  test('rejects a file of a wrong type with the text and does not hand it out', () => {
    const { onFile, zone } = renderZone()

    drop(zone, [makeFile('a.pdf', 'application/pdf')])

    expect(screen.getByRole('alert')).toHaveTextContent(LABELS.wrongType)
    expect(zone).toHaveAccessibleDescription(LABELS.wrongType)
    expect(onFile).not.toHaveBeenCalled()
  })

  test('rejects a file over the limit with the text and does not hand it out', () => {
    const { onFile, zone } = renderZone()

    drop(zone, [makeFile('a.png', 'image/png', MAX_SIZE + 1)])

    expect(screen.getByRole('alert')).toHaveTextContent(LABELS.tooLarge)
    expect(onFile).not.toHaveBeenCalled()
  })

  test('accepts a file of exactly the limit', () => {
    const { onFile, zone } = renderZone()

    drop(zone, [makeFile('a.png', 'image/png', MAX_SIZE)])

    expect(onFile).toHaveBeenCalledTimes(1)
  })

  test('checks the type before the size', () => {
    const { zone } = renderZone()

    drop(zone, [makeFile('a.pdf', 'application/pdf', MAX_SIZE + 1)])

    expect(screen.getByRole('alert')).toHaveTextContent(LABELS.wrongType)
  })

  test('clears the rejection when the next file fits', () => {
    const { zone } = renderZone()

    drop(zone, [makeFile('a.pdf', 'application/pdf')])
    drop(zone, [makeFile('a.png', 'image/png')])

    expect(screen.queryByRole('alert')).toBeNull()
  })

  test('checks a file chosen in the picker the same way', () => {
    const { onFile } = renderZone()
    const input = getInput()
    if (!input) throw new Error('no file input')
    const good = makeFile('a.png', 'image/png')

    fireEvent.change(input, {
      target: { files: [makeFile('a.pdf', 'application/pdf')] },
    })
    expect(onFile).not.toHaveBeenCalled()
    expect(screen.getByRole('alert')).toHaveTextContent(LABELS.wrongType)

    fireEvent.change(input, { target: { files: [good] } })
    expect(onFile).toHaveBeenCalledExactlyOnceWith(good)
  })

  test('passes accept to the picker', () => {
    renderZone({ accept: 'image/png,.jpg' })

    expect(getInput()).toHaveAttribute('accept', 'image/png,.jpg')
  })

  test('marks the zone while a file is dragged over it', () => {
    const { zone } = renderZone()

    expect(zone).not.toHaveAttribute('data-dragging')

    fireEvent.dragEnter(zone)
    expect(zone).toHaveAttribute('data-dragging', 'true')

    fireEvent.dragLeave(zone)
    expect(zone).not.toHaveAttribute('data-dragging')
  })

  test('stops the mark and the browser default on drop', () => {
    const { zone } = renderZone()
    const event = createEvent.drop(zone, { dataTransfer: { files: [] } })

    fireEvent.dragEnter(zone)
    fireEvent(zone, event)

    expect(event.defaultPrevented).toBe(true)
    expect(zone).not.toHaveAttribute('data-dragging')
  })

  test('shows no progress by default', () => {
    renderZone()

    expect(screen.queryByRole('progressbar')).toBeNull()
  })

  test('shows the progress and ignores drops while it runs', () => {
    const { onFile, zone } = renderZone({ progress: 40 })

    drop(zone, [makeFile('a.png', 'image/png')])

    expect(
      screen.getByRole('progressbar', { name: LABELS.progress }),
    ).toHaveAttribute('value', '40')
    expect(zone).toHaveAttribute('aria-busy', 'true')
    expect(onFile).not.toHaveBeenCalled()
  })

  test('shows an error from outside', () => {
    const { zone } = renderZone({ error: 'Upload failed' })

    expect(screen.getByRole('alert')).toHaveTextContent('Upload failed')
    expect(zone).toHaveAccessibleDescription('Upload failed')
  })

  test('prefers its own rejection to the error from outside', () => {
    const { zone } = renderZone({ error: 'Upload failed' })

    drop(zone, [makeFile('a.pdf', 'application/pdf')])

    expect(screen.getByRole('alert')).toHaveTextContent(LABELS.wrongType)
  })

  test('is not usable when disabled', () => {
    const { onFile, zone } = renderZone({ disabled: true })

    drop(zone, [makeFile('a.png', 'image/png')])

    expect(zone).toBeDisabled()
    expect(onFile).not.toHaveBeenCalled()
  })
})
