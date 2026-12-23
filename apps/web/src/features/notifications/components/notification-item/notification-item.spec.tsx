import { screen } from '@testing-library/react'
import { describe, expect, test } from 'vitest'
import type { Notification } from '@atrium/shared'
import { renderWithRouter } from '@shared/testing/render-with-router'
import { buildNotification } from '../../testing'
import { NotificationItem } from './notification-item'

function renderItem(overrides: Partial<Notification>) {
  return renderWithRouter(
    <ul>
      <NotificationItem
        notification={buildNotification(1, overrides)}
        onOpen={() => undefined}
      />
    </ul>,
  )
}

describe('NotificationItem', () => {
  test('names a person who is gone', async () => {
    await renderItem({ actor: null })

    expect(screen.getByText('Видалений користувач')).toBeVisible()
  })

  test.each(['task_due_soon', 'task_overdue'] as const)(
    'names nobody for %s, which nobody caused',
    async (type) => {
      await renderItem({ type, actor: null })

      expect(screen.queryByText('Видалений користувач')).not.toBeInTheDocument()
    },
  )
})
