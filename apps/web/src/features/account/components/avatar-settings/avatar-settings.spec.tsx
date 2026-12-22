import { act, fireEvent, screen, waitFor } from '@testing-library/react'
import { describe, expect, test } from 'vitest'
import { AUTH_RESPONSE } from '@features/auth/testing'
import { countRequests } from '@shared/testing/count-requests'
import { errorResponse } from '@shared/testing/error-response'
import { renderWithProviders } from '@shared/testing/render-with-providers'
import { stubFetchHandler } from '@shared/testing/stub-fetch-handler'
import { stubXhr } from '@shared/testing/stub-xhr'
import { ProfileSection } from '../profile-section'

const FILE_ID = '0195d6c0-0000-7000-8000-000000000001'

const OLD_URL = 'http://storage.test/atrium/accounts/ada/old.webp'

const NEW_URL = 'http://storage.test/atrium/accounts/ada/new.webp'

const AVATAR_PATH = '/api/v1/account/avatar'

const CONFIRM_PATH = `/api/v1/files/${FILE_ID}/confirm`

const FILE = {
  id: FILE_ID,
  purpose: 'avatar',
  name: 'me.png',
  mime: 'image/png',
  size: 3,
  status: 'ready',
  createdAt: '2026-12-22T10:00:00.000Z',
}

const PICTURE = new File(['abc'], 'me.png', { type: 'image/png' })

interface Answers {
  avatarUrl?: string | null
  confirm?: () => Response
  change?: () => Response
}

function stubAccountApi(answers: Answers = {}) {
  let avatarUrl = answers.avatarUrl ?? null

  return stubFetchHandler((request) => {
    const { pathname } = new URL(request.url)

    if (pathname === CONFIRM_PATH) {
      return answers.confirm?.() ?? Response.json({ file: FILE })
    }

    if (pathname === '/api/v1/files') {
      return Response.json({
        file: { ...FILE, status: 'pending' },
        upload: { url: 'http://storage.test/atrium', fields: { key: 'tmp/x' } },
      })
    }

    if (pathname === AVATAR_PATH) {
      if (answers.change) return answers.change()

      const isRemoval = request.method === 'DELETE'

      avatarUrl = isRemoval ? null : NEW_URL

      if (isRemoval) return new Response(null, { status: 204 })
    }

    return Response.json({ user: { ...AUTH_RESPONSE.user, avatarUrl } })
  })
}

async function renderProfile() {
  const requests = stubXhr()

  renderWithProviders(<ProfileSection />)

  const change = await screen.findByRole('button', { name: 'Змінити аватар' })

  return { requests, change }
}

function getPicture() {
  return screen.getByRole('img', { name: 'Ada' }).querySelector('img')
}

function chooseFile(file = PICTURE) {
  const input = document.querySelector('input[type="file"]')

  if (!input) throw new Error('no file input')

  fireEvent.change(input, { target: { files: [file] } })
}

describe('AvatarSettings', () => {
  test('shows the picture larger than beside a name', async () => {
    stubAccountApi()

    await renderProfile()

    expect(screen.getByRole('img', { name: 'Ada' })).toHaveAttribute(
      'data-size',
      'lg',
    )
  })

  test('offers no removal to a person without a picture', async () => {
    stubAccountApi()

    const { change } = await renderProfile()

    expect(change).toHaveTextContent('Змінити')
    expect(change).toHaveAttribute('aria-expanded', 'false')
    expect(
      screen.queryByRole('button', { name: 'Прибрати аватар' }),
    ).not.toBeInTheDocument()
    expect(getPicture()).toBeNull()
  })

  test('opens and closes a drop zone for pictures', async () => {
    stubAccountApi()

    const { change } = await renderProfile()

    fireEvent.click(change)

    const zone = screen.getByRole('button', {
      name: /^Виберіть картинку або перетягніть її сюди PNG, JPEG або WebP, до 5 МБ/,
    })

    expect(change).toHaveAttribute('aria-expanded', 'true')
    expect(document.querySelector('input[type="file"]')).toHaveAttribute(
      'accept',
      'image/png,image/jpeg,image/webp',
    )

    fireEvent.click(change)

    expect(zone).not.toBeInTheDocument()
    expect(change).toHaveAttribute('aria-expanded', 'false')
  })

  test('uploads a picture, sets it and closes the zone', async () => {
    const fetchMock = stubAccountApi()

    const { requests, change } = await renderProfile()

    fireEvent.click(change)
    chooseFile()

    await waitFor(() => expect(requests).toHaveLength(1))
    act(() => requests[0]?.progress(1, 4))

    expect(
      screen.getByRole('progressbar', { name: 'Завантаження файлу' }),
    ).toHaveAttribute('value', '25')

    act(() => requests[0]?.respond(204))

    await waitFor(() => expect(getPicture()).toHaveAttribute('src', NEW_URL))
    expect(countRequests(fetchMock, AVATAR_PATH)).toBe(1)
    await waitFor(() => expect(change).toHaveAttribute('aria-expanded', 'false'))
    expect(change).toHaveFocus()
    expect(screen.getByRole('button', { name: 'Прибрати аватар' })).toBeEnabled()
  })

  test('cancels the upload and keeps the zone for another file', async () => {
    const fetchMock = stubAccountApi({ avatarUrl: OLD_URL })

    const { requests, change } = await renderProfile()

    fireEvent.click(change)
    chooseFile()
    await waitFor(() => expect(requests).toHaveLength(1))

    expect(screen.getByRole('button', { name: 'Прибрати аватар' })).toBeDisabled()

    fireEvent.click(screen.getByRole('button', { name: 'Скасувати' }))

    await waitFor(() =>
      expect(screen.queryByRole('progressbar')).not.toBeInTheDocument(),
    )
    expect(requests[0]?.abort).toHaveBeenCalledOnce()
    expect(countRequests(fetchMock, CONFIRM_PATH)).toBe(0)
    expect(countRequests(fetchMock, AVATAR_PATH)).toBe(0)
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    expect(change).toHaveFocus()
    expect(change).toHaveAttribute('aria-expanded', 'true')
    expect(getPicture()).toHaveAttribute('src', OLD_URL)

    chooseFile()

    await waitFor(() => expect(requests).toHaveLength(2))
  })

  test('shows the text of a refused confirmation and sets nothing', async () => {
    const fetchMock = stubAccountApi({
      confirm: () => errorResponse(422, 'FILE_TYPE_MISMATCH'),
    })

    const { requests, change } = await renderProfile()

    fireEvent.click(change)
    chooseFile()
    await waitFor(() => expect(requests).toHaveLength(1))
    act(() => requests[0]?.respond(204))

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Вміст файлу не відповідає його типу',
    )
    expect(change).toHaveAttribute('aria-expanded', 'true')
    expect(countRequests(fetchMock, AVATAR_PATH)).toBe(0)
  })

  test('shows the error of setting the picture in the zone', async () => {
    stubAccountApi({ change: () => errorResponse(422, 'FILE_NOT_CONFIRMED') })

    const { requests, change } = await renderProfile()

    fireEvent.click(change)
    chooseFile()
    await waitFor(() => expect(requests).toHaveLength(1))
    act(() => requests[0]?.respond(204))

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Завантаження не завершено. Завантажте файл ще раз',
    )
    expect(change).toHaveAttribute('aria-expanded', 'true')
  })

  test('removes the picture after a confirmation and brings the initials back', async () => {
    const fetchMock = stubAccountApi({ avatarUrl: OLD_URL })

    const { change } = await renderProfile()

    fireEvent.click(screen.getByRole('button', { name: 'Прибрати аватар' }))

    expect(
      screen.getByRole('dialog', { name: 'Прибрати аватар?' }),
    ).toBeInTheDocument()
    expect(countRequests(fetchMock, AVATAR_PATH)).toBe(0)

    fireEvent.click(screen.getByRole('button', { name: 'Прибрати' }))

    await waitFor(() => expect(getPicture()).toBeNull())
    expect(screen.getByRole('img', { name: 'Ada' })).toHaveTextContent('A')
    expect(countRequests(fetchMock, AVATAR_PATH)).toBe(1)
    await waitFor(() => expect(change).toHaveFocus())
  })

  test('keeps the picture and tells when the removal fails', async () => {
    stubAccountApi({
      avatarUrl: OLD_URL,
      change: () => Response.json({}, { status: 500 }),
    })

    await renderProfile()

    fireEvent.click(screen.getByRole('button', { name: 'Прибрати аватар' }))
    fireEvent.click(screen.getByRole('button', { name: 'Прибрати' }))

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Щось пішло не так. Спробуйте ще раз',
    )
    expect(getPicture()).toHaveAttribute('src', OLD_URL)
  })
})
