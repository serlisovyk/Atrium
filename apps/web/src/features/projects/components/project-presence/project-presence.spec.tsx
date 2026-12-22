import { act, screen, within } from '@testing-library/react'
import { beforeEach, describe, expect, test } from 'vitest'
import { SOCKET_EVENT } from '@atrium/shared'
import { renderRoute } from '@app/testing/render-route'
import { fakeSocket } from '@shared/testing/fake-socket'
import { stubMatchMedia } from '@shared/testing/stub-match-media'
import { AUTH_RESPONSE } from '@features/auth/testing'
import { stubTasksApi } from '@features/tasks/testing'
import { WORKSPACE } from '@features/workspaces/testing'
import { PROJECT, SECOND_PROJECT } from '../../testing'

const PROJECT_URL = '/workspaces/ada-lab/projects/WEB'

const GROUP_NAME = /^Зараз у проєкті/

const ME = {
  id: AUTH_RESPONSE.user.id,
  name: AUTH_RESPONSE.user.name,
  avatarUrl: null,
}

function person(index: number) {
  return {
    id: `6e5b4a8b-0f4c-4e5d-9b4f-4acd0e5c4f${String(index).padStart(2, '0')}`,
    name: `Person ${index}`,
    avatarUrl: null,
  }
}

async function openProject() {
  stubTasksApi(WORKSPACE, [PROJECT, SECOND_PROJECT], { tasks: [] })

  await renderRoute(PROJECT_URL)

  await screen.findByRole('heading', { level: 1, name: PROJECT.name })

  act(() => fakeSocket.serverConnects())
}

function present(users: readonly object[], projectId = PROJECT.id) {
  act(() =>
    fakeSocket.serverEmits(SOCKET_EVENT.PROJECT_PRESENCE, { projectId, users }),
  )
}

beforeEach(() => stubMatchMedia(true))

describe('ProjectPresence', () => {
  test('shows nothing before the server sends the list', async () => {
    await openProject()

    expect(screen.queryByRole('group', { name: GROUP_NAME })).not.toBeInTheDocument()
  })

  test('is hidden while the viewer is alone in the project', async () => {
    await openProject()

    present([ME])

    expect(screen.queryByRole('group', { name: GROUP_NAME })).not.toBeInTheDocument()
  })

  test('shows the others and never the viewer, naming them for a screen reader', async () => {
    await openProject()

    present([ME, person(1), person(2)])

    const group = await screen.findByRole('group', {
      name: 'Зараз у проєкті: Person 1, Person 2',
    })

    expect(within(group).getAllByRole('img')).toHaveLength(2)
    expect(
      within(group).queryByRole('img', { name: ME.name }),
    ).not.toBeInTheDocument()
  })

  test('shows the picture of a person who has one', async () => {
    await openProject()

    present([ME, { ...person(1), avatarUrl: 'https://s.test/a.webp' }, person(2)])

    const group = await screen.findByRole('group', { name: GROUP_NAME })

    const first = within(group).getByRole('img', { name: 'Person 1' })
    const second = within(group).getByRole('img', { name: 'Person 2' })

    expect(first.querySelector('img')).toHaveAttribute(
      'src',
      'https://s.test/a.webp',
    )
    expect(second.querySelector('img')).toBeNull()
  })

  test('shows four avatars and the rest as «+N»', async () => {
    await openProject()

    present([ME, ...[1, 2, 3, 4, 5, 6].map(person)])

    const group = await screen.findByRole('group', { name: GROUP_NAME })

    expect(within(group).getAllByRole('img')).toHaveLength(4)
    expect(within(group).getByText('+2')).toBeInTheDocument()
  })

  test('follows the list: a person who leaves is gone, the stack hides with the last one', async () => {
    await openProject()

    present([ME, person(1), person(2)])
    await screen.findByRole('group', { name: GROUP_NAME })

    present([ME, person(2)])

    const group = await screen.findByRole('group', {
      name: 'Зараз у проєкті: Person 2',
    })

    expect(within(group).getAllByRole('img')).toHaveLength(1)

    present([ME])

    expect(screen.queryByRole('group', { name: GROUP_NAME })).not.toBeInTheDocument()
  })

  test('ignores the list of another project', async () => {
    await openProject()

    present([ME, person(1)], SECOND_PROJECT.id)

    expect(screen.queryByRole('group', { name: GROUP_NAME })).not.toBeInTheDocument()
  })
})
