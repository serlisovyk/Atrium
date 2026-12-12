import { fireEvent, screen } from '@testing-library/react'

export function clickCloseButton() {
  const [button] = screen.getAllByRole('button', { name: 'Закрити' })

  if (!button) throw new Error('No close button')

  fireEvent.click(button)
}
