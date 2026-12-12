import { fireEvent, screen } from '@testing-library/react'

export function pickDate(label: string, action: string) {
  fireEvent.click(screen.getByRole('button', { name: new RegExp(`^${label}`) }))
  fireEvent.click(screen.getByRole('button', { name: action }))
}
