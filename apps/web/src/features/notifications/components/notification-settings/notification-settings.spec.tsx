import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { afterEach, describe, expect, test } from 'vitest'
import type { NotificationType, Workspace } from '@atrium/shared'
import { errorResponse } from '@shared/testing/error-response'
import { renderWithProviders } from '@shared/testing/render-with-providers'
import { stubFetchHandler } from '@shared/testing/stub-fetch-handler'
import { useToastStore } from '@shared/toast'
import {
  SECOND_WORKSPACE,
  WORKSPACE,
  answerWorkspaces,
} from '@features/workspaces/testing'
import {
  buildNotificationPreferences,
  createNotificationPreferencesApi,
} from '../../testing'
import { NotificationSettings } from './notification-settings'

const ADMIN_WORKSPACE: Workspace = { ...SECOND_WORKSPACE, role: 'admin' }

function renderSettings(
  disabled: readonly NotificationType[] = [],
  workspaces: readonly Workspace[] = [WORKSPACE],
) {
  const preferences = createNotificationPreferencesApi(
    buildNotificationPreferences(disabled),
  )

  stubFetchHandler(async (request) => {
    return (
      (await preferences.answer(request)) ??
      answerWorkspaces(request, workspaces) ??
      errorResponse(404, 'NOT_FOUND')
    )
  })

  renderWithProviders(<NotificationSettings />)

  return preferences
}

function getSwitch(name: string) {
  return screen.findByRole('switch', { name })
}

afterEach(() => {
  useToastStore.getState().close()
})

describe('NotificationSettings', () => {
  test('shows a skeleton while the preferences load', () => {
    renderSettings()

    expect(
      screen.getByRole('status', { name: 'Завантаження налаштувань сповіщень' }),
    ).toBeInTheDocument()
  })

  test('shows the load error with a retry that loads again', async () => {
    const { failRead } = renderSettings()

    failRead(true)

    expect(
      await screen.findByText('Не вдалося завантажити налаштування сповіщень'),
    ).toBeInTheDocument()

    failRead(false)

    fireEvent.click(screen.getByRole('button', { name: 'Спробувати ще раз' }))

    expect(await getSwitch('Зміна статусу')).toBeChecked()
  })

  test('groups the types and shows the admin group to an owner', async () => {
    renderSettings()

    await getSwitch('Зміна статусу')

    expect(
      screen
        .getAllByRole('heading', { level: 2 })
        .map((heading) => heading.textContent),
    ).toEqual(['Задачі', 'Згадки', 'Доступ', 'Для адміністраторів'])
    expect(
      within(screen.getByRole('region', { name: 'Задачі' })).getAllByRole('switch'),
    ).toHaveLength(5)
    expect(
      screen.getByRole('switch', { name: 'Зміна статусу' }),
    ).toHaveAccessibleDescription(
      'Коли змінюється статус задачі, яку ви відстежуєте',
    )
  })

  test('has a switch for each deadline reminder, on by default and off when turned off', async () => {
    renderSettings(['task_overdue'])

    expect(await getSwitch('Термін завтра')).toBeChecked()
    expect(await getSwitch('Прострочений термін')).not.toBeChecked()
  })

  test('shows the admin group to an admin of any workspace', async () => {
    renderSettings([], [SECOND_WORKSPACE, ADMIN_WORKSPACE])

    expect(
      await screen.findByRole('switch', { name: 'Прийняте запрошення' }),
    ).toBeChecked()
  })

  test('hides the admin group from a person who manages no workspace', async () => {
    renderSettings([], [SECOND_WORKSPACE])

    await getSwitch('Зміна статусу')

    expect(screen.queryByRole('region', { name: 'Для адміністраторів' })).toBeNull()
    expect(screen.queryByRole('switch', { name: 'Прийняте запрошення' })).toBeNull()
  })

  test('checks the switches of the enabled types only', async () => {
    renderSettings(['comment_mention'])

    expect(await getSwitch('Згадка в коментарі')).not.toBeChecked()
    expect(await getSwitch('Призначення')).toBeChecked()
  })

  test('turning a type off sends the whole list with that type disabled', async () => {
    const { saves } = renderSettings()

    fireEvent.click(await getSwitch('Зміна статусу'))

    await waitFor(() => expect(saves).toHaveLength(1))

    expect(saves[0]).toEqual(buildNotificationPreferences(['task_status_changed']))
    expect(await getSwitch('Зміна статусу')).not.toBeChecked()
  })

  test('turning a type back on sends it enabled with the others as they are', async () => {
    const { saves } = renderSettings(['task_status_changed', 'comment_mention'])

    fireEvent.click(await getSwitch('Зміна статусу'))

    await waitFor(() => expect(saves).toHaveLength(1))

    expect(saves[0]).toEqual(buildNotificationPreferences(['comment_mention']))
  })

  test('sends a hidden type with its current value', async () => {
    const { saves } = renderSettings(['invite_accepted'], [SECOND_WORKSPACE])

    fireEvent.click(await getSwitch('Зміна статусу'))

    await waitFor(() => expect(saves).toHaveLength(1))

    expect(saves[0]).toEqual(
      buildNotificationPreferences(['invite_accepted', 'task_status_changed']),
    )
  })

  test('restores the switch and shows a toast when saving fails', async () => {
    const { failSave, saves } = renderSettings()

    const control = await getSwitch('Зміна статусу')

    failSave(true)

    fireEvent.click(control)

    await waitFor(() => {
      expect(useToastStore.getState().message).toBe(
        'Не вдалося зберегти налаштування',
      )
    })

    expect(saves).toHaveLength(1)
    expect(control).toBeChecked()
    expect(screen.getByRole('switch', { name: 'Призначення' })).toBeChecked()
  })
})
