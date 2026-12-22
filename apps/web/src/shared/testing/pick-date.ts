import { fireEvent, screen } from '@testing-library/react'

export function pickDate(label: string, action: string) {
  const triggers = screen.getAllByRole('combobox', { name: label })

  fireEvent.click(triggers.at(-1) ?? document.body)
  fireEvent.click(screen.getByRole('button', { name: action }))
}
