import { screen } from '@testing-library/react'

const POPUP_ROLES = ['listbox', 'dialog']

interface FieldScope {
  getAllByLabelText: (label: string) => HTMLElement[]
}

export function getField(label: string, scope: FieldScope = screen) {
  const field = scope
    .getAllByLabelText(label)
    .find((element) => !POPUP_ROLES.includes(element.getAttribute('role') ?? ''))

  if (!field) throw new Error(`No field labelled ${label}`)

  return field
}
