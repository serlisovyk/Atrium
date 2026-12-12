import { fireEvent } from '@testing-library/react'
import { getField } from './get-field'

export function fillField(label: string, value: string) {
  fireEvent.change(getField(label), { target: { value } })
}
