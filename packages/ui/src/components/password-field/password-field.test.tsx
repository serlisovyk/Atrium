import { fireEvent, render, screen } from '@testing-library/react'
import { createRef } from 'react'
import { describe, expect, test } from 'vitest'
import { PasswordField } from './password-field'

function renderField() {
  render(
    <PasswordField
      label="Password"
      showLabel="Show password"
      hideLabel="Hide password"
    />,
  )

  return screen.getByLabelText('Password', { selector: 'input' })
}

describe('PasswordField', () => {
  test('hides the password by default', () => {
    const input = renderField()

    expect(input).toHaveAttribute('type', 'password')
    expect(screen.getByRole('button', { name: 'Show password' })).toBeInTheDocument()
  })

  test('shows the password after the button is pressed', () => {
    const input = renderField()

    fireEvent.click(screen.getByRole('button', { name: 'Show password' }))

    expect(input).toHaveAttribute('type', 'text')
    expect(screen.getByRole('button', { name: 'Hide password' })).toBeInTheDocument()
  })

  test('hides the password again on a second press', () => {
    const input = renderField()

    fireEvent.click(screen.getByRole('button', { name: 'Show password' }))
    fireEvent.click(screen.getByRole('button', { name: 'Hide password' }))

    expect(input).toHaveAttribute('type', 'password')
  })

  test('points the button at the input', () => {
    const input = renderField()

    expect(screen.getByRole('button', { name: 'Show password' })).toHaveAttribute(
      'aria-controls',
      input.id,
    )
  })

  test('keeps what was typed when the visibility changes', () => {
    const input = renderField()

    fireEvent.change(input, { target: { value: 'secret' } })
    fireEvent.click(screen.getByRole('button', { name: 'Show password' }))

    expect(input).toHaveValue('secret')
  })

  test('shows the hint and the error like a text field', () => {
    render(
      <PasswordField
        label="Password"
        showLabel="Show"
        hideLabel="Hide"
        hint="8 characters or more"
        error="Too short"
      />,
    )

    const input = screen.getByLabelText('Password', { selector: 'input' })

    expect(input).toHaveAttribute('aria-invalid', 'true')
    expect(input).toHaveAccessibleDescription('8 characters or more Too short')
  })

  test('gives the ref to the input', () => {
    const ref = createRef<HTMLInputElement>()

    render(
      <PasswordField label="Password" showLabel="Show" hideLabel="Hide" ref={ref} />,
    )

    expect(ref.current).toBe(
      screen.getByLabelText('Password', { selector: 'input' }),
    )
  })
})
