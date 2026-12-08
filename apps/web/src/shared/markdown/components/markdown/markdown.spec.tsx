import { render, screen } from '@testing-library/react'
import { describe, expect, test } from 'vitest'
import { Markdown } from './markdown'

describe('Markdown', () => {
  test('renders emphasis, lists and code', () => {
    const { container } = render(
      <Markdown>{'**bold**\n\n- one\n- two\n\n`code`'}</Markdown>,
    )

    expect(screen.getByText('bold').tagName).toBe('STRONG')
    expect(screen.getAllByRole('listitem')).toHaveLength(2)
    expect(container.querySelector('code')).toHaveTextContent('code')
  })

  test('shows a script tag as text and never creates the element', () => {
    const { container } = render(
      <Markdown>{'<script>window.hacked = true</script>'}</Markdown>,
    )

    expect(container.querySelector('script')).toBeNull()
    expect(container).toHaveTextContent('<script>window.hacked = true</script>')
  })

  test('shows raw html as text', () => {
    const { container } = render(
      <Markdown>{'<img src="x" onerror="alert(1)"> <b>raw</b>'}</Markdown>,
    )

    expect(container.querySelector('img')).toBeNull()
    expect(container.querySelector('b')).toBeNull()
    expect(container).toHaveTextContent('<b>raw</b>')
  })

  test('opens a link in a new tab without leaking the opener', () => {
    render(<Markdown>{'[Atrium](https://example.com/page)'}</Markdown>)

    const link = screen.getByRole('link', { name: 'Atrium' })

    expect(link).toHaveAttribute('href', 'https://example.com/page')
    expect(link).toHaveAttribute('target', '_blank')
    expect(link).toHaveAttribute('rel', 'noopener noreferrer')
  })

  test('drops the url of a javascript link', () => {
    render(<Markdown>{'[click](javascript:alert(1))'}</Markdown>)

    expect(screen.getByText('click').closest('a')?.getAttribute('href')).toBeFalsy()
  })
})
