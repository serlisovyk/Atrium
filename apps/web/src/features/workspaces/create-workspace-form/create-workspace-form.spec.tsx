import { fireEvent, screen, waitFor } from '@testing-library/react'
import { describe, expect, test, vi } from 'vitest'
import { countRequests } from '@shared/testing/count-requests'
import { errorResponse } from '@shared/testing/error-response'
import { fillField } from '@shared/testing/fill-field'
import { renderWithRouter } from '@shared/testing/render-with-router'
import { stubFetchHandler } from '@shared/testing/stub-fetch-handler'
import { WORKSPACE } from '@shared/testing/workspace.fixture'
import { CreateWorkspaceForm } from './create-workspace-form'

const WORKSPACES_PATH = '/api/v1/workspaces'

const NAME_LABEL = 'Назва'

const SUBMIT_NAME = /Створити/

function submit() {
  fireEvent.click(screen.getByRole('button', { name: SUBMIT_NAME }))
}

describe('CreateWorkspaceForm', () => {
  test('has a labelled name field and no slug field', async () => {
    await renderWithRouter(<CreateWorkspaceForm />)

    expect(screen.getByLabelText(NAME_LABEL)).toHaveAttribute('autocomplete', 'off')
    expect(screen.getAllByRole('textbox')).toHaveLength(1)
  })

  test('shows the error of an empty name at the field and sends nothing', async () => {
    const fetchMock = stubFetchHandler(() => Response.json({ workspace: WORKSPACE }))

    await renderWithRouter(<CreateWorkspaceForm />)

    submit()

    const name = screen.getByLabelText(NAME_LABEL)

    await waitFor(() => {
      expect(name).toHaveFocus()
    })

    expect(name).toBeInvalid()
    expect(name).toHaveAccessibleDescription("Обов'язкове поле")
    expect(countRequests(fetchMock, WORKSPACES_PATH)).toBe(0)
  })

  test('sends the trimmed name only and reports the creation', async () => {
    const fetchMock = stubFetchHandler(() =>
      Response.json({ workspace: WORKSPACE }, { status: 201 }),
    )
    const onCreated = vi.fn()

    await renderWithRouter(<CreateWorkspaceForm onCreated={onCreated} />)

    fillField(NAME_LABEL, '  Ada Lab ')
    submit()

    await waitFor(() => {
      expect(onCreated).toHaveBeenCalledTimes(1)
    })

    const [request] = fetchMock.mock.calls[0] ?? []

    expect(request?.method).toBe('POST')
    expect(await request?.json()).toEqual({ name: 'Ada Lab' })
  })

  test('shows a too-long name at the field', async () => {
    const fetchMock = stubFetchHandler(() => Response.json({ workspace: WORKSPACE }))

    await renderWithRouter(<CreateWorkspaceForm />)

    fillField(NAME_LABEL, 'a'.repeat(101))
    submit()

    await waitFor(() => {
      expect(screen.getByLabelText(NAME_LABEL)).toBeInvalid()
    })

    expect(screen.getByLabelText(NAME_LABEL)).toHaveAccessibleDescription(
      'Занадто довге значення',
    )
    expect(countRequests(fetchMock, WORKSPACES_PATH)).toBe(0)
  })

  test('shows a general error on 500 and does not report a creation', async () => {
    stubFetchHandler(() => errorResponse(500, 'INTERNAL'))

    const onCreated = vi.fn()

    await renderWithRouter(<CreateWorkspaceForm onCreated={onCreated} />)

    fillField(NAME_LABEL, 'Ada Lab')
    submit()

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Щось пішло не так. Спробуйте ще раз',
    )
    expect(onCreated).not.toHaveBeenCalled()
  })

  test('disables the button with a spinner and sends one request for a double submit', async () => {
    const fetchMock = stubFetchHandler(() => new Promise<Response>(() => undefined))

    await renderWithRouter(<CreateWorkspaceForm />)

    fillField(NAME_LABEL, 'Ada Lab')
    submit()

    const button = await screen.findByRole('button', { name: SUBMIT_NAME })

    await waitFor(() => {
      expect(button).toBeDisabled()
    })

    expect(screen.getByRole('status', { name: 'Зачекайте' })).toBeInTheDocument()

    fireEvent.click(button)
    fireEvent.submit(button)

    expect(countRequests(fetchMock, WORKSPACES_PATH)).toBe(1)
  })
})
