import { QueryClientProvider } from '@tanstack/react-query'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { describe, expect, test, vi } from 'vitest'
import { z } from 'zod'
import { PictureWorkspaceContext } from '@shared/markdown'
import { answerUpload } from '@shared/testing/answer-upload'
import { createTestQueryClient } from '@shared/testing/create-test-query-client'
import { stubFetchHandler } from '@shared/testing/stub-fetch-handler'
import { stubXhr } from '@shared/testing/stub-xhr'
import type { FormFieldConfig } from '../../types'
import { Form } from '../form'

interface NoteValues {
  body: string
}

const FIELD: FormFieldConfig<NoteValues> = {
  name: 'body',
  type: 'markdown',
  label: 'tasks.fields.comment',
}

const WAIT_MESSAGE = /Дочекайтеся, поки завантажиться картинка/

const REFERENCE = '![a.png](atrium-file:0195d6c0-0000-7000-8000-000000000001)'

function renderForm() {
  const xhrs = stubXhr()

  stubFetchHandler(
    (request) => answerUpload(request) ?? new Response(null, { status: 500 }),
  )

  const onSubmit = vi.fn(() => Promise.resolve())

  render(
    <QueryClientProvider client={createTestQueryClient()}>
      <PictureWorkspaceContext value="ada-lab">
        <Form
          schema={z.object({ body: z.string() })}
          defaultValues={{ body: '' }}
          fields={[FIELD]}
          submitLabel="tasks.feed.submit"
          onSubmit={onSubmit}
        />
      </PictureWorkspaceContext>
    </QueryClientProvider>,
  )

  const field = screen.getByLabelText('Коментар')

  return { field, xhrs, onSubmit }
}

function paste(field: HTMLElement) {
  const file = new File(['abc'], 'a.png', { type: 'image/png' })

  fireEvent.paste(field, {
    clipboardData: { files: [file], getData: () => '' },
  })
}

function valueOf(field: HTMLElement) {
  return field instanceof HTMLTextAreaElement ? field.value : ''
}

async function finishUpload(xhrs: ReturnType<typeof stubXhr>, index = 0) {
  await waitFor(() => expect(xhrs).toHaveLength(index + 1))
  await act(async () => {
    xhrs[index]?.respond(204)
    await Promise.resolve()
  })
}

function submit() {
  fireEvent.click(screen.getByRole('button', { name: 'Надіслати' }))
}

describe('a markdown field with pictures', () => {
  test('does not submit while a picture uploads, then submits its reference', async () => {
    const { field, xhrs, onSubmit } = renderForm()

    paste(field)
    submit()

    expect(await screen.findByText(WAIT_MESSAGE)).toBeVisible()
    expect(onSubmit).not.toHaveBeenCalled()

    await finishUpload(xhrs)

    await waitFor(() => expect(field).toHaveValue(REFERENCE))
    await waitFor(() => expect(screen.queryByText(WAIT_MESSAGE)).toBeNull())

    submit()

    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalledExactlyOnceWith({ body: REFERENCE })
    })
  })

  test('drops the line an undo brought back and submits the rest', async () => {
    const { field, xhrs, onSubmit } = renderForm()

    paste(field)
    const placeholder = valueOf(field)
    await finishUpload(xhrs)
    await waitFor(() => expect(field).toHaveValue(REFERENCE))

    fireEvent.change(field, { target: { value: `Hi\n${placeholder}` } })
    submit()

    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalledExactlyOnceWith({ body: 'Hi\n' })
    })
    expect(field).toHaveValue('Hi\n')
    expect(screen.queryByText(WAIT_MESSAGE)).toBeNull()

    fireEvent.change(field, { target: { value: REFERENCE } })
    submit()

    await waitFor(() => {
      expect(onSubmit).toHaveBeenLastCalledWith({ body: REFERENCE })
    })
  })

  test('holds for the running upload beside an undone one', async () => {
    const { field, xhrs, onSubmit } = renderForm()

    paste(field)
    const undone = valueOf(field)
    await finishUpload(xhrs)
    await waitFor(() => expect(field).toHaveValue(REFERENCE))

    fireEvent.change(field, { target: { value: '' } })
    paste(field)
    const text = `${undone}\n${valueOf(field)}`
    fireEvent.change(field, { target: { value: text } })
    submit()

    expect(await screen.findByText(WAIT_MESSAGE)).toBeVisible()
    expect(onSubmit).not.toHaveBeenCalled()
    expect(field).toHaveValue(text)

    await finishUpload(xhrs, 1)
    await waitFor(() => expect(valueOf(field)).toContain('atrium-file:'))
    submit()

    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalledExactlyOnceWith({
        body: expect.stringMatching(/^!\[a\.png\]\(atrium-file:[^)]+\)$/),
      })
    })
  })

  test('shows the finished picture in a preview opened during the upload', async () => {
    const { field, xhrs } = renderForm()

    paste(field)
    fireEvent.click(screen.getByRole('radio', { name: 'Перегляд' }))

    expect(screen.getByText('Завантаження a.png…')).toBeVisible()

    await finishUpload(xhrs)

    await waitFor(() => {
      expect(screen.queryByText('Завантаження a.png…')).toBeNull()
    })
  })
})
