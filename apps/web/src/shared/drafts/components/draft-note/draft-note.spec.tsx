import { fireEvent, render, screen } from '@testing-library/react'
import { expect, test, vi } from 'vitest'
import { DraftNote } from './draft-note'

test('DraftNote says the draft was restored and discards it on request', () => {
  const onDiscard = vi.fn()

  render(<DraftNote onDiscard={onDiscard} />)

  expect(screen.getByText('Відновлено чернетку')).toBeVisible()

  fireEvent.click(screen.getByRole('button', { name: 'Скасувати' }))

  expect(onDiscard).toHaveBeenCalledOnce()
})
