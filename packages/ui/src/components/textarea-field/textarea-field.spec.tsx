import { render, screen } from '@testing-library/react'
import { describe, expect, test } from 'vitest'
import { TextareaField } from './textarea-field'

describe('TextareaField', () => {
  test('is found by its label', () => {
    render(<TextareaField label="Description" />)

    expect(screen.getByLabelText('Description')).toBeInstanceOf(HTMLTextAreaElement)
  })

  test('describes the text area by the hint and the error', () => {
    render(<TextareaField label="Description" hint="Markdown" error="Too long" />)

    const textarea = screen.getByLabelText('Description')

    expect(textarea).toHaveAccessibleDescription('Markdown Too long')
    expect(textarea).toHaveAttribute('aria-invalid', 'true')
    expect(screen.getByRole('alert')).toHaveTextContent('Too long')
  })

  test('shows an action beside the label', () => {
    render(<TextareaField label="Description" action={<button>Preview</button>} />)

    expect(screen.getByRole('button', { name: 'Preview' })).toBeVisible()
  })

  test('hides the text area but keeps it and its label', () => {
    render(<TextareaField label="Description" defaultValue="Draft" isCollapsed />)

    expect(screen.getByText('Description')).toBeVisible()
    expect(
      screen.getByLabelText('Description', { selector: 'textarea' }),
    ).not.toBeVisible()
    expect(screen.getByDisplayValue('Draft')).toBeInTheDocument()
  })

  test('passes the native attributes on', () => {
    render(<TextareaField label="Description" rows={6} disabled />)

    const textarea = screen.getByLabelText('Description')

    expect(textarea).toHaveAttribute('rows', '6')
    expect(textarea).toBeDisabled()
  })
})
