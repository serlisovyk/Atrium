import { render, screen } from '@testing-library/react'
import { createRef } from 'react'
import { describe, expect, test } from 'vitest'
import { TextField } from './text-field'

describe('TextField', () => {
  test('is found by its label', () => {
    render(<TextField label="Email" />)

    expect(screen.getByLabelText('Email')).toBeInstanceOf(HTMLInputElement)
  })

  test('describes the input by the hint', () => {
    render(<TextField label="Email" hint="We never share it" />)

    expect(screen.getByLabelText('Email')).toHaveAccessibleDescription(
      'We never share it',
    )
  })

  test('marks the input invalid and describes it by the error', () => {
    render(<TextField label="Email" error="Enter a valid email" />)

    const input = screen.getByLabelText('Email')

    expect(input).toHaveAttribute('aria-invalid', 'true')
    expect(input).toHaveAccessibleDescription('Enter a valid email')
  })

  test('describes the input by the hint and the error together', () => {
    render(<TextField label="Email" hint="Work address" error="Required" />)

    expect(screen.getByLabelText('Email')).toHaveAccessibleDescription(
      'Work address Required',
    )
  })

  test('announces the error', () => {
    render(<TextField label="Email" error="Required" />)

    expect(screen.getByRole('alert')).toHaveTextContent('Required')
  })

  test('is valid and undescribed without a hint or an error', () => {
    render(<TextField label="Email" />)

    const input = screen.getByLabelText('Email')

    expect(input).not.toHaveAttribute('aria-invalid')
    expect(input).not.toHaveAttribute('aria-describedby')
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  test('keeps the id it is given', () => {
    render(<TextField label="Email" id="email" />)

    expect(screen.getByLabelText('Email')).toHaveAttribute('id', 'email')
  })

  test('keeps the described-by of the caller', () => {
    render(
      <>
        <p id="note">Note</p>
        <TextField label="Email" aria-describedby="note" hint="Hint" />
      </>,
    )

    expect(screen.getByLabelText('Email')).toHaveAccessibleDescription('Note Hint')
  })

  test('gives the ref to the input', () => {
    const ref = createRef<HTMLInputElement>()

    render(<TextField label="Email" ref={ref} />)

    expect(ref.current).toBe(screen.getByLabelText('Email'))
  })

  test('passes native input props through', () => {
    render(<TextField label="Email" type="email" disabled />)

    const input = screen.getByLabelText('Email')

    expect(input).toHaveAttribute('type', 'email')
    expect(input).toBeDisabled()
  })

  test('renders the action next to the input', () => {
    render(<TextField label="Email" action={<button type="button">Go</button>} />)

    expect(screen.getByRole('button', { name: 'Go' })).toBeInTheDocument()
  })
})

describe('TextField title variant', () => {
  test('is still found by its label and marks the field as a title', () => {
    render(<TextField label="Title" variant="title" />)

    expect(screen.getByLabelText('Title').closest('[data-variant]')).toHaveAttribute(
      'data-variant',
      'title',
    )
  })

  test('has no variant by default', () => {
    render(<TextField label="Title" />)

    expect(screen.getByLabelText('Title').closest('[data-variant]')).toBeNull()
  })
})
