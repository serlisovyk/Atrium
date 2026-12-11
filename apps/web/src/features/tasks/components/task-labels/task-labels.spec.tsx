import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { beforeEach, describe, expect, test } from 'vitest'
import {
  TASK_LABELS_MAX,
  type Label,
  type Task,
  type WorkspaceRole,
} from '@atrium/shared'
import { renderRoute } from '@app/testing/render-route'
import { stubMatchMedia } from '@shared/testing/stub-match-media'
import {
  BUG_LABEL,
  DESIGN_LABEL,
  DOCS_LABEL,
  LABELS,
  stubLabelsApi,
} from '@features/labels/testing'
import { OWNER_MEMBER } from '@features/members/testing'
import { ARCHIVED_PROJECT, PROJECT } from '@features/projects/testing'
import { WORKSPACE } from '@features/workspaces/testing'
import { FOOTER_TASK } from '../../testing'

const TASK_URL = '/workspaces/ada-lab/projects/WEB/tasks/1'

interface RenderLabelsOptions {
  role?: WorkspaceRole
  url?: string
  task?: Task
  labels?: readonly Label[]
}

async function renderLabels({
  role = 'member',
  url = TASK_URL,
  task = FOOTER_TASK,
  labels = LABELS,
}: RenderLabelsOptions = {}) {
  const api = stubLabelsApi({ ...WORKSPACE, role }, [PROJECT, ARCHIVED_PROJECT], {
    labels,
    tasks: [task],
  })

  const result = await renderRoute(url)

  const dialog = within(await screen.findByRole('dialog'))

  const input = await dialog.findByRole('combobox', { name: 'Мітки' })

  return { ...api, ...result, dialog, input }
}

type FetchMock = Awaited<ReturnType<typeof renderLabels>>['fetchMock']

async function bodiesOf(fetchMock: FetchMock, method: string) {
  const bodies: unknown[] = []

  for (const [request] of fetchMock.mock.calls) {
    if (request.method === method) bodies.push(await request.clone().json())
  }

  return bodies
}

function chosenLabels(dialog: Awaited<ReturnType<typeof renderLabels>>['dialog']) {
  return dialog
    .queryAllByRole('button', { name: /^Прибрати мітку / })
    .map((button) => button.getAttribute('aria-label'))
}

describe('TaskLabels', () => {
  beforeEach(() => stubMatchMedia(true))

  test('shows the labels of the task as chips in the field', async () => {
    const { dialog } = await renderLabels({
      task: { ...FOOTER_TASK, labelIds: [DOCS_LABEL.id, BUG_LABEL.id] },
    })

    expect(chosenLabels(dialog)).toEqual([
      'Прибрати мітку docs',
      'Прибрати мітку bug',
    ])
  })

  test('skips a label of the task that the project no longer has', async () => {
    const { dialog } = await renderLabels({
      task: {
        ...FOOTER_TASK,
        labelIds: ['c0000000-0000-4000-8000-0000000000ff', BUG_LABEL.id],
      },
    })

    expect(chosenLabels(dialog)).toEqual(['Прибрати мітку bug'])
  })

  test('adds a label with one request that carries the whole new set', async () => {
    const { dialog, input, fetchMock } = await renderLabels({
      task: { ...FOOTER_TASK, labelIds: [BUG_LABEL.id] },
    })

    fireEvent.click(input)
    fireEvent.click(dialog.getByRole('option', { name: 'docs' }))

    await waitFor(() =>
      expect(chosenLabels(dialog)).toEqual([
        'Прибрати мітку bug',
        'Прибрати мітку docs',
      ]),
    )
    expect(await bodiesOf(fetchMock, 'PATCH')).toEqual([
      { labelIds: [BUG_LABEL.id, DOCS_LABEL.id] },
    ])
  })

  test('clears a label with the button of its chip', async () => {
    const { dialog, fetchMock } = await renderLabels({
      task: { ...FOOTER_TASK, labelIds: [BUG_LABEL.id, DOCS_LABEL.id] },
    })

    fireEvent.click(dialog.getByRole('button', { name: 'Прибрати мітку bug' }))

    await waitFor(() =>
      expect(chosenLabels(dialog)).toEqual(['Прибрати мітку docs']),
    )
    expect(await bodiesOf(fetchMock, 'PATCH')).toEqual([
      { labelIds: [DOCS_LABEL.id] },
    ])
  })

  test('filters the labels by the typed name', async () => {
    const { dialog, input } = await renderLabels()

    fireEvent.change(input, { target: { value: 'DES' } })

    expect(
      within(dialog.getByRole('listbox'))
        .getAllByRole('option')
        .map(({ textContent }) => textContent),
    ).toEqual(['design', 'Створити мітку «DES»'])
  })

  test('creates a label from the search with the next colour and puts it on the task', async () => {
    const { dialog, input, fetchMock } = await renderLabels()

    fireEvent.change(input, { target: { value: 'perf' } })
    fireEvent.click(dialog.getByRole('option', { name: 'Створити мітку «perf»' }))

    await waitFor(() =>
      expect(chosenLabels(dialog)).toEqual(['Прибрати мітку perf']),
    )

    const [created] = await bodiesOf(fetchMock, 'POST')
    const [patch] = await bodiesOf(fetchMock, 'PATCH')

    expect(created).toEqual({ name: 'perf', color: 'yellow' })
    expect(patch).toEqual({ labelIds: [expect.any(String)] })
    expect(input).toHaveValue('')
  })

  test('is driven from the keyboard: arrows, Enter and Backspace', async () => {
    const { dialog, input, fetchMock } = await renderLabels()

    input.focus()
    fireEvent.change(input, { target: { value: 'des' } })
    fireEvent.keyDown(input, { key: 'Enter' })

    await waitFor(() =>
      expect(chosenLabels(dialog)).toEqual(['Прибрати мітку design']),
    )

    fireEvent.keyDown(input, { key: 'ArrowDown' })
    fireEvent.keyDown(input, { key: 'ArrowDown' })
    fireEvent.keyDown(input, { key: 'Enter' })

    await waitFor(() =>
      expect(chosenLabels(dialog)).toEqual([
        'Прибрати мітку design',
        'Прибрати мітку docs',
      ]),
    )

    fireEvent.keyDown(input, { key: 'Backspace' })

    await waitFor(() =>
      expect(chosenLabels(dialog)).toEqual(['Прибрати мітку design']),
    )
    expect(await bodiesOf(fetchMock, 'PATCH')).toEqual([
      { labelIds: [DESIGN_LABEL.id] },
      { labelIds: [DESIGN_LABEL.id, DOCS_LABEL.id] },
      { labelIds: [DESIGN_LABEL.id] },
    ])
  })

  test('offers no more labels at the limit and says why', async () => {
    const labels = Array.from({ length: TASK_LABELS_MAX + 1 }, (_item, index) => ({
      id: `c0000000-0000-4000-8000-${String(index).padStart(12, '0')}`,
      name: `label ${String(index).padStart(3, '0')}`,
      color: 'gray' as const,
    }))

    const { dialog, input } = await renderLabels({
      labels,
      task: {
        ...FOOTER_TASK,
        labelIds: labels.slice(0, TASK_LABELS_MAX).map(({ id }) => id),
      },
    })

    fireEvent.click(input)

    expect(dialog.getByRole('option', { name: 'label 100' })).toHaveAttribute(
      'aria-disabled',
      'true',
    )
    expect(dialog.getByText('Найбільше 100 міток')).toBeVisible()
  })

  describe('errors', () => {
    test('says that a label was deleted when the task is refused it, and keeps the choice', async () => {
      const { dialog, input, rejectTaskLabels } = await renderLabels({
        task: { ...FOOTER_TASK, labelIds: [BUG_LABEL.id] },
      })

      rejectTaskLabels(true)
      fireEvent.click(input)
      fireEvent.click(dialog.getByRole('option', { name: 'docs' }))

      expect(await dialog.findByRole('alert')).toHaveTextContent(
        'Мітку вже видалено. Оберіть мітки ще раз',
      )
      expect(chosenLabels(dialog)).toEqual(['Прибрати мітку bug'])
    })

    test('says that the name is taken when a label is created over a new one', async () => {
      const { dialog, input, addLabel } = await renderLabels()

      addLabel({ id: crypto.randomUUID(), name: 'perf', color: 'green' })
      fireEvent.change(input, { target: { value: 'perf' } })
      fireEvent.click(dialog.getByRole('option', { name: 'Створити мітку «perf»' }))

      expect(await dialog.findByRole('alert')).toHaveTextContent(
        'Ця назва вже зайнята',
      )
      expect(chosenLabels(dialog)).toEqual([])
    })

    test('clears the message on the next successful change', async () => {
      const { dialog, input, rejectTaskLabels } = await renderLabels()

      rejectTaskLabels(true)
      fireEvent.click(input)
      fireEvent.click(dialog.getByRole('option', { name: 'docs' }))

      await dialog.findByRole('alert')

      rejectTaskLabels(false)
      fireEvent.click(dialog.getByRole('option', { name: 'docs' }))

      await waitFor(() =>
        expect(chosenLabels(dialog)).toEqual(['Прибрати мітку docs']),
      )
      expect(dialog.queryByRole('alert')).toBeNull()
    })
  })

  describe('read-only', () => {
    const LABELLED_TASK = {
      ...FOOTER_TASK,
      assigneeId: OWNER_MEMBER.userId,
      labelIds: [BUG_LABEL.id],
    }

    test('shows the labels to a guest and does not let them change any', async () => {
      const { dialog, input } = await renderLabels({
        role: 'guest',
        task: LABELLED_TASK,
      })

      expect(input).toBeDisabled()
      expect(input.parentElement).toHaveTextContent('bug')
      expect(dialog.queryByRole('button', { name: /^Прибрати мітку / })).toBeNull()
    })

    test('says there are none on a task of a guest with no labels', async () => {
      const { input } = await renderLabels({
        role: 'guest',
        task: { ...FOOTER_TASK, labelIds: [] },
      })

      expect(input).toHaveAttribute('placeholder', 'Міток немає')
    })

    test('is read-only in an archived project', async () => {
      const { dialog, input } = await renderLabels({
        role: 'owner',
        url: '/workspaces/ada-lab/projects/OLD/tasks/1',
        task: { ...LABELLED_TASK, key: 'OLD-1' },
      })

      expect(input).toBeDisabled()
      expect(dialog.queryByRole('button', { name: /^Прибрати мітку / })).toBeNull()
    })
  })
})
