import { render, screen } from '@testing-library/react'
import { describe, expect, test } from 'vitest'
import { Highlight } from './highlight'

describe('Highlight', () => {
  test('wraps the matches in mark elements', () => {
    const { container } = render(<Highlight text="Ada ada" query="ada" />)

    const marks = container.querySelectorAll('mark')

    expect(marks).toHaveLength(2)
    expect(marks[0]).toHaveTextContent('Ada')
    expect(container).toHaveTextContent('Ada ada')
  })

  test('renders a query with special characters as text', () => {
    const { container } = render(<Highlight text="a+b (x)" query="a+b" />)

    expect(container.querySelector('mark')).toHaveTextContent('a+b')
  })

  test('renders the text without marks when the query is empty', () => {
    render(<Highlight text="Ada" query="" />)

    expect(screen.getByText('Ada')).toBeInTheDocument()
    expect(document.querySelector('mark')).toBeNull()
  })

  test('renders the text without marks when there is no query', () => {
    render(<Highlight text="Ada" />)

    expect(document.querySelector('mark')).toBeNull()
  })
})
