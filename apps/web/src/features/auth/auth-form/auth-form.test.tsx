import { fireEvent, render, screen } from '@testing-library/react'
import type { SubmitEvent } from 'react'
import { describe, expect, test, vi } from 'vitest'
import { AuthForm } from './auth-form'

describe('AuthForm', () => {
  test('shows its fields and a submit button that sends the form', () => {
    const onSubmit = vi.fn((event: SubmitEvent) => event.preventDefault())

    render(
      <AuthForm submitLabel="Увійти" isPending={false} onSubmit={onSubmit}>
        <input aria-label="Пошта" />
      </AuthForm>,
    )

    fireEvent.click(screen.getByRole('button', { name: 'Увійти' }))

    expect(screen.getByLabelText('Пошта')).toBeInTheDocument()
    expect(onSubmit).toHaveBeenCalledTimes(1)
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
  })

  test('disables the button and shows a spinner while pending', () => {
    render(<AuthForm submitLabel="Увійти" isPending onSubmit={() => undefined} />)

    expect(screen.getByRole('button', { name: /Увійти/ })).toBeDisabled()
    expect(screen.getByRole('status', { name: 'Зачекайте' })).toBeInTheDocument()
  })

  test.each([
    ['INVALID_CREDENTIALS', 'Невірна пошта або пароль'],
    ['TOO_MANY_REQUESTS', 'Забагато спроб. Спробуйте пізніше'],
    ['GENERAL', 'Щось пішло не так. Спробуйте ще раз'],
  ] as const)('announces the %s error', (formError, text) => {
    render(
      <AuthForm
        submitLabel="Увійти"
        isPending={false}
        formError={formError}
        onSubmit={() => undefined}
      />,
    )

    expect(screen.getByRole('alert')).toHaveTextContent(text)
  })
})
