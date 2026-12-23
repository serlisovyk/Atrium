import { render, screen } from '@testing-library/react'
import { describe, expect, test } from 'vitest'
import { TimeReportPeople } from './time-report-people'

describe('TimeReportPeople', () => {
  test('names a person who is gone', () => {
    render(
      <TimeReportPeople
        people={[
          {
            userId: 'f3d6bd39-0b1f-4f5c-8a23-3a4a0d9d5d11',
            name: null,
            avatarUrl: null,
            spentMinutes: 60,
            taskCount: 1,
          },
        ]}
        spentMinutes={60}
        taskCount={1}
      />,
    )

    expect(screen.getByRole('row', { name: /Видалений користувач/ })).toBeVisible()
  })
})
