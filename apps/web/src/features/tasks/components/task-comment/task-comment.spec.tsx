import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { beforeEach, describe, expect, test } from 'vitest'
import type { TaskFeedItem, WorkspaceRole } from '@atrium/shared'
import { renderRoute } from '@app/testing/render-route'
import { fillField } from '@shared/testing/fill-field'
import { stubMatchMedia } from '@shared/testing/stub-match-media'
import { ADMIN_MEMBER } from '@features/members/testing'
import { ARCHIVED_PROJECT, PROJECT } from '@features/projects/testing'
import { WORKSPACE } from '@features/workspaces/testing'
import {
  FEED,
  FOOTER_TASK,
  OWN_COMMENT,
  TASKS,
  clickCloseButton,
  stubTasksApi,
} from '../../testing'
import { z } from 'zod'

const draftSchema = z.object({ text: z.string() })

const TASK_URL = '/workspaces/ada-lab/projects/WEB/tasks/1'

const COMMENTS_PATH = '/api/v1/workspaces/ada-lab/projects/WEB/tasks/1/comments'

const DRAFT_KEY =
  'atrium.draft.f3d6bd39-0b1f-4f5c-8a23-3a4a0d9d5d11.b0000000-0000-4000-8000-000000000001.comment'

const ARCHIVED_TASK = { ...FOOTER_TASK, key: 'OLD-1' }

interface RenderFeedOptions {
  role?: WorkspaceRole
  isArchived?: boolean
  feed?: readonly TaskFeedItem[]
}

async function renderFeed({
  role = 'member',
  isArchived,
  feed = FEED,
}: RenderFeedOptions = {}) {
  const api = stubTasksApi({ ...WORKSPACE, role }, [PROJECT, ARCHIVED_PROJECT], {
    tasks: isArchived ? [ARCHIVED_TASK] : TASKS,
    feed,
  })

  const result = await renderRoute(
    isArchived ? '/workspaces/ada-lab/projects/OLD/tasks/1' : TASK_URL,
  )

  const dialog = within(await screen.findByRole('dialog'))

  const section = within(await dialog.findByRole('region', { name: 'Активність' }))

  await section.findByRole('list', { name: 'Записи задачі' })

  return { ...api, ...result, dialog, section }
}

function cardOf(text: string) {
  const card = screen.getByText(text).closest('li')

  if (!card) throw new Error(`No card for ${text}`)

  return within(card)
}

beforeEach(() => localStorage.clear())

type FetchMock = Awaited<ReturnType<typeof renderFeed>>['fetchMock']

async function bodiesOf(fetchMock: FetchMock, method: string) {
  const bodies: unknown[] = []

  for (const [request] of fetchMock.mock.calls) {
    const { pathname } = new URL(request.url)

    if (request.method === method && pathname.startsWith(COMMENTS_PATH)) {
      bodies.push(await request.clone().json())
    }
  }

  return bodies
}

describe('The author of a comment', () => {
  test('is shown with their picture', async () => {
    stubMatchMedia(true)

    const author = {
      ...OWN_COMMENT.author,
      id: ADMIN_MEMBER.userId,
      name: ADMIN_MEMBER.name,
      avatarUrl: 'https://s.test/a.webp',
    }
    const { section } = await renderFeed({
      feed: [{ ...OWN_COMMENT, author }],
    })

    const avatar = section.getByRole('img', { name: ADMIN_MEMBER.name })

    expect(avatar.querySelector('img')).toHaveAttribute(
      'src',
      'https://s.test/a.webp',
    )
  })

  test('is a grey avatar and no name of their own once they are gone', async () => {
    const { section } = await renderFeed({
      feed: [{ ...OWN_COMMENT, author: null }],
    })

    const avatar = section.getByRole('img', { name: 'Видалений користувач' })

    expect(avatar).toHaveAttribute('data-anonymous')
    expect(avatar.textContent).toBe('')
    expect(section.getByText('Видалений користувач')).toBeVisible()
  })
})

describe('The comment form', () => {
  beforeEach(() => stubMatchMedia(true))

  test('sends a comment, shows it at the end of the feed and empties the form', async () => {
    const { section, fetchMock } = await renderFeed()

    fillField('Коментар', '  Done **today**  ')
    fireEvent.click(section.getByRole('button', { name: 'Надіслати' }))

    expect(await section.findByText('today')).toBeVisible()

    const entries = section.getAllByRole('listitem')

    expect(entries).toHaveLength(5)
    expect(entries[4]).toHaveTextContent('Done today')
    expect(section.getByLabelText('Коментар')).toHaveValue('')
    await expect(bodiesOf(fetchMock, 'POST')).resolves.toEqual([
      { body: 'Done **today**' },
    ])
  })

  test('mentions a person: the list follows the typed letters, Enter writes the mention and it is sent', async () => {
    const { section, fetchMock } = await renderFeed()

    const textarea = section.getByLabelText('Коментар')

    fillField('Коментар', 'Thanks @Gra')

    expect(await section.findByRole('option', { name: /Grace/ })).toBeVisible()
    expect(section.queryByRole('option', { name: /Linus/ })).toBeNull()

    fireEvent.keyDown(textarea, { key: 'Enter' })

    expect(textarea).toHaveValue(`Thanks @[Grace](user:${ADMIN_MEMBER.userId}) `)
    expect(section.queryByRole('listbox')).toBeNull()

    fireEvent.click(section.getByRole('button', { name: 'Надіслати' }))

    expect(await section.findByText('@Grace')).toBeVisible()
    await expect(bodiesOf(fetchMock, 'POST')).resolves.toEqual([
      { body: `Thanks @[Grace](user:${ADMIN_MEMBER.userId})` },
    ])
  })

  test('sends the comment with Ctrl+Enter', async () => {
    const { section, fetchMock } = await renderFeed()

    fillField('Коментар', 'From the keyboard')
    fireEvent.keyDown(section.getByLabelText('Коментар'), {
      key: 'Enter',
      ctrlKey: true,
    })

    expect(await section.findByText('From the keyboard')).toBeVisible()
    await expect(bodiesOf(fetchMock, 'POST')).resolves.toHaveLength(1)
  })

  test('previews the text with the markdown renderer', async () => {
    const { section } = await renderFeed()

    fillField('Коментар', 'A **bold** word')
    fireEvent.click(section.getByRole('radio', { name: 'Перегляд' }))

    expect(section.getByText('bold').tagName).toBe('STRONG')
  })

  test('sends nothing for an empty text', async () => {
    const { section, fetchMock } = await renderFeed()

    fillField('Коментар', '   ')
    fireEvent.click(section.getByRole('button', { name: 'Надіслати' }))

    expect(await section.findByRole('alert')).toBeVisible()
    await expect(bodiesOf(fetchMock, 'POST')).resolves.toEqual([])
  })

  test('keeps the text and says so when the send fails', async () => {
    const { section, failComment } = await renderFeed()

    failComment(true)
    fillField('Коментар', 'Will fail')
    fireEvent.click(section.getByRole('button', { name: 'Надіслати' }))

    expect(await section.findByRole('alert')).toHaveTextContent(
      'Щось пішло не так. Спробуйте ще раз',
    )
    expect(section.getByLabelText('Коментар')).toHaveValue('Will fail')
  })

  test('is not shown in an archived project', async () => {
    const { section } = await renderFeed({ isArchived: true })

    expect(section.queryByLabelText('Коментар')).not.toBeInTheDocument()
    expect(
      section.queryByRole('button', { name: 'Надіслати' }),
    ).not.toBeInTheDocument()
    expect(section.getByText('Looks')).toBeVisible()
  })
})

describe('The comment draft', () => {
  beforeEach(() => stubMatchMedia(true))

  function storedText(key = DRAFT_KEY) {
    const stored = localStorage.getItem(key)

    if (stored === null) return null

    return draftSchema.parse(JSON.parse(stored)).text
  }

  function seedDraft(text: string, key = DRAFT_KEY) {
    localStorage.setItem(key, JSON.stringify({ text, savedAt: Date.now() }))
  }

  test('is kept while the user types', async () => {
    await renderFeed()

    fillField('Коментар', 'Half a thought')

    expect(storedText()).toBeNull()
    await waitFor(() => expect(storedText()).toBe('Half a thought'))
  })

  test('comes back with a note when the task is opened again', async () => {
    const { router } = await renderFeed()

    fillField('Коментар', 'Half a thought')
    clickCloseButton()
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())

    router.history.push(TASK_URL)

    const reopened = within(
      await within(await screen.findByRole('dialog')).findByRole('region', {
        name: 'Активність',
      }),
    )

    expect(await reopened.findByLabelText('Коментар')).toHaveValue('Half a thought')
    expect(reopened.getByText('Відновлено чернетку')).toBeVisible()
  })

  test('is restored after a reload', async () => {
    seedDraft('Written before the reload')

    const { section } = await renderFeed()

    expect(section.getByLabelText('Коментар')).toHaveValue(
      'Written before the reload',
    )
    expect(section.getByText('Відновлено чернетку')).toBeVisible()
  })

  test('is not restored for another task or another user', async () => {
    seedDraft('Another task', DRAFT_KEY.replace('0001.comment', '0002.comment'))
    seedDraft('Another user', DRAFT_KEY.replace('f3d6bd39', 'a3d6bd39'))

    const { section } = await renderFeed()

    expect(section.getByLabelText('Коментар')).toHaveValue('')
    expect(section.queryByText('Відновлено чернетку')).not.toBeInTheDocument()
  })

  test('is thrown away with the note by Скасувати', async () => {
    seedDraft('Not needed')

    const { section } = await renderFeed()

    fireEvent.click(section.getByRole('button', { name: 'Скасувати' }))

    expect(section.getByLabelText('Коментар')).toHaveValue('')
    expect(section.getByLabelText('Коментар')).toHaveFocus()
    expect(section.queryByText('Відновлено чернетку')).not.toBeInTheDocument()
    expect(storedText()).toBeNull()
  })

  test('is removed when the comment is sent', async () => {
    seedDraft('Ready to go')

    const { section } = await renderFeed()

    fireEvent.click(section.getByRole('button', { name: 'Надіслати' }))

    expect(await section.findByText('Ready to go')).toBeVisible()
    await waitFor(() => expect(storedText()).toBeNull())
    expect(section.queryByText('Відновлено чернетку')).not.toBeInTheDocument()
  })

  test('stays when the send fails', async () => {
    seedDraft('Will fail')

    const { section, failComment } = await renderFeed()

    failComment(true)
    fireEvent.click(section.getByRole('button', { name: 'Надіслати' }))

    expect(await section.findByRole('alert')).toBeVisible()
    expect(storedText()).toBe('Will fail')
  })
})

describe('A comment', () => {
  beforeEach(() => stubMatchMedia(true))

  test('is edited in place by its author', async () => {
    const { section, fetchMock } = await renderFeed()

    const own = cardOf('Looks')

    fireEvent.click(own.getByRole('button', { name: 'Редагувати коментар' }))

    const textarea = own.getByLabelText('Коментар')

    expect(textarea).toHaveValue(OWN_COMMENT.body)

    fireEvent.change(textarea, { target: { value: 'Looks great' } })
    fireEvent.click(own.getByRole('button', { name: 'Зберегти' }))

    expect(await section.findByText('Looks great')).toBeVisible()
    expect(await section.findByText('змінено')).toBeVisible()
    expect(
      section.queryByRole('button', { name: 'Скасувати' }),
    ).not.toBeInTheDocument()
    await expect(bodiesOf(fetchMock, 'PATCH')).resolves.toEqual([
      { body: 'Looks great' },
    ])
  })

  test('keeps its text when the edit is cancelled', async () => {
    const { section, fetchMock } = await renderFeed()

    const own = cardOf('Looks')

    fireEvent.click(own.getByRole('button', { name: 'Редагувати коментар' }))
    fireEvent.change(own.getByLabelText('Коментар'), { target: { value: 'Other' } })
    fireEvent.click(own.getByRole('button', { name: 'Скасувати' }))

    expect(section.getByText('Looks')).toBeVisible()
    expect(section.queryByText('Other')).not.toBeInTheDocument()
    await expect(bodiesOf(fetchMock, 'PATCH')).resolves.toEqual([])
  })

  test('cannot be edited by someone else, whatever their role', async () => {
    await renderFeed({ role: 'owner' })

    const other = cardOf('Please add a test')

    expect(
      other.queryByRole('button', { name: 'Редагувати коментар' }),
    ).not.toBeInTheDocument()
  })

  test('is deleted by its author after a confirmation', async () => {
    const { section, fetchMock } = await renderFeed()

    fireEvent.click(
      cardOf('Looks').getByRole('button', { name: 'Видалити коментар' }),
    )

    const confirm = within(
      await screen.findByRole('dialog', { name: 'Видалити коментар?' }),
    )

    expect(section.getByText('Looks')).toBeVisible()

    fireEvent.click(confirm.getByRole('button', { name: 'Видалити' }))

    await waitFor(() => expect(section.queryByText('Looks')).not.toBeInTheDocument())

    const deletes = fetchMock.mock.calls.filter(([request]) => {
      return request.method === 'DELETE'
    })

    expect(deletes).toHaveLength(1)
  })

  test('stays when the deletion is cancelled', async () => {
    const { section } = await renderFeed()

    fireEvent.click(
      cardOf('Looks').getByRole('button', { name: 'Видалити коментар' }),
    )

    const confirm = within(
      await screen.findByRole('dialog', { name: 'Видалити коментар?' }),
    )

    fireEvent.click(confirm.getByRole('button', { name: 'Скасувати' }))

    expect(section.getByText('Looks')).toBeVisible()
  })

  test.each(['owner', 'admin'] as const)(
    'of another person is deleted by an %s',
    async (role) => {
      const { section } = await renderFeed({ role })

      fireEvent.click(
        cardOf('Please add a test').getByRole('button', {
          name: 'Видалити коментар',
        }),
      )
      fireEvent.click(
        within(
          await screen.findByRole('dialog', { name: 'Видалити коментар?' }),
        ).getByRole('button', { name: 'Видалити' }),
      )

      await waitFor(() =>
        expect(section.queryByText('Please add a test')).not.toBeInTheDocument(),
      )
    },
  )

  test.each(['member', 'guest'] as const)(
    'of another person cannot be deleted by a %s',
    async (role) => {
      await renderFeed({ role })

      expect(
        cardOf('Please add a test').queryByRole('button', {
          name: 'Видалити коментар',
        }),
      ).not.toBeInTheDocument()
    },
  )

  test('says so when the deletion fails', async () => {
    const { section, failComment } = await renderFeed()

    failComment(true)
    fireEvent.click(
      cardOf('Looks').getByRole('button', { name: 'Видалити коментар' }),
    )
    fireEvent.click(
      within(
        await screen.findByRole('dialog', { name: 'Видалити коментар?' }),
      ).getByRole('button', { name: 'Видалити' }),
    )

    expect(await section.findByText('Не вдалося видалити коментар')).toBeVisible()
    expect(section.getByText('Looks')).toBeVisible()
  })

  test('has no actions in an archived project', async () => {
    const { section } = await renderFeed({ role: 'owner', isArchived: true })

    expect(
      section.queryByRole('button', { name: 'Редагувати коментар' }),
    ).not.toBeInTheDocument()
    expect(
      section.queryByRole('button', { name: 'Видалити коментар' }),
    ).not.toBeInTheDocument()
  })

  test('shows the checkboxes of a comment read-only', async () => {
    const { section, fetchMock } = await renderFeed({
      feed: [{ ...OWN_COMMENT, body: '- [ ] Open step\n- [x] Done step' }],
    })

    const box = section.getByRole('checkbox', { name: 'Open step' })

    expect(box).toBeDisabled()
    expect(section.getByRole('checkbox', { name: 'Done step' })).toBeChecked()

    fireEvent.click(box)

    expect(box).not.toBeChecked()
    expect(
      fetchMock.mock.calls.some(([request]) => request.method === 'PATCH'),
    ).toBe(false)
  })
})
