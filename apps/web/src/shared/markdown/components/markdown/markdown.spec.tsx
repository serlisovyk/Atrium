import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, test, vi } from 'vitest'
import { MentionDirectoryContext } from '@shared/mentions'
import { Markdown } from './markdown'

const OLENA_ID = '2a1d0c47-6b0e-4a1f-9d0b-0c8f6a1e0b02'
const TARAS_ID = '3b2e1d58-7c1f-4b2a-8e1c-1d9a7b2f1c03'
const GONE_ID = '4c3f2e69-8d2a-4c3b-9f2d-2eab8c3a2d04'

const NAMES = new Map([
  [OLENA_ID, 'Олена'],
  [TARAS_ID, 'Тарас'],
])

function renderWithDirectory(source: string, currentUserId: string | null = null) {
  return render(
    <MentionDirectoryContext value={{ names: NAMES, currentUserId }}>
      <Markdown>{source}</Markdown>
    </MentionDirectoryContext>,
  )
}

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

  test('draws a table and struck text', () => {
    render(<Markdown>{'| a | b |\n| - | - |\n| 1 | 2 |\n\n~~old~~'}</Markdown>)

    expect(screen.getByRole('table')).toBeVisible()
    expect(screen.getByRole('columnheader', { name: 'a' })).toBeVisible()
    expect(screen.getByText('old').tagName).toBe('DEL')
  })

  test('turns a bare address into a link', () => {
    render(<Markdown>{'see https://example.com/x now'}</Markdown>)

    expect(
      screen.getByRole('link', { name: 'https://example.com/x' }),
    ).toHaveAttribute('target', '_blank')
  })

  describe('task items', () => {
    const SOURCE =
      '- [ ] same\n- [x] done\n- [ ] same\n  - [ ] nested\n\n```\n- [ ] code\n```'

    function checkboxAt(name: string, index: number) {
      const box = screen.getAllByRole('checkbox', { name }).at(index)

      if (!box) throw new Error(`no checkbox ${index} named ${name}`)

      return box
    }

    test('draws them as checkboxes named by their own text, read-only without onChange', () => {
      render(<Markdown>{SOURCE}</Markdown>)

      const boxes = screen.getAllByRole('checkbox')

      expect(boxes).toHaveLength(4)
      expect(screen.getByRole('checkbox', { name: 'done' })).toBeChecked()
      expect(screen.getByRole('checkbox', { name: 'nested' })).not.toBeChecked()
      expect(screen.getAllByRole('checkbox', { name: 'same' })).toHaveLength(2)
      boxes.forEach((box) => expect(box).toBeDisabled())
    })

    test('does not count a code block or a bracket pair inside a line', () => {
      render(<Markdown>{'```\n- [ ] code\n```\n\ntext [ ] more'}</Markdown>)

      expect(screen.queryByRole('checkbox')).toBeNull()
    })

    test('hands onChange the text with exactly the clicked item flipped', () => {
      const onChange = vi.fn()

      render(<Markdown onChange={onChange}>{SOURCE}</Markdown>)

      fireEvent.click(checkboxAt('same', 1))

      expect(onChange).toHaveBeenCalledExactlyOnceWith(
        SOURCE.replace('- [ ] same\n  - [ ] nested', '- [x] same\n  - [ ] nested'),
      )
    })

    test('flips a nested item and a checked item', () => {
      const onChange = vi.fn()

      render(<Markdown onChange={onChange}>{SOURCE}</Markdown>)

      fireEvent.click(checkboxAt('nested', 0))
      fireEvent.click(checkboxAt('done', 0))

      expect(onChange).toHaveBeenNthCalledWith(
        1,
        SOURCE.replace('[ ] nested', '[x] nested'),
      )
      expect(onChange).toHaveBeenNthCalledWith(
        2,
        SOURCE.replace('[x] done', '[ ] done'),
      )
    })
  })

  describe('mentions', () => {
    test('shows a mention as the current name of the person, not its label', () => {
      const { container } = renderWithDirectory(
        `Look, @[Old name](user:${OLENA_ID}), please`,
      )

      expect(container).toHaveTextContent('Look, @Олена, please')
      expect(screen.getByText('@Олена').tagName).toBe('SPAN')
      expect(screen.queryByRole('link')).toBeNull()
    })

    test('names an id that is not in the directory as unknown', () => {
      renderWithDirectory(`@[Ghost](user:${GONE_ID})`)

      expect(screen.getByText('@невідомий')).toBeVisible()
      expect(screen.queryByText(/Ghost/)).toBeNull()
    })

    test('shows a mention with no directory as unknown', () => {
      render(<Markdown>{`@[Olena](user:${OLENA_ID})`}</Markdown>)

      expect(screen.getByText('@невідомий')).toBeVisible()
    })

    test('marks the mention of the reader', () => {
      renderWithDirectory(
        `@[a](user:${OLENA_ID}) and @[b](user:${TARAS_ID})`,
        OLENA_ID,
      )

      expect(screen.getByText('@Олена')).toHaveAttribute('data-own', 'true')
      expect(screen.getByText('@Тарас')).not.toHaveAttribute('data-own')
    })

    test('finds a mention inside emphasis and a list', () => {
      renderWithDirectory(`- **@[x](user:${OLENA_ID})** done`)

      expect(screen.getByText('@Олена')).toBeVisible()
    })

    test('leaves mentions in code as the text they are', () => {
      const fence = '```'

      const { container } = renderWithDirectory(
        `\`@[x](user:${OLENA_ID})\`\n\n${fence}\n@[y](user:${TARAS_ID})\n${fence}`,
      )

      expect(screen.queryByText('@Олена')).toBeNull()
      expect(container).toHaveTextContent(`@[x](user:${OLENA_ID})`)
      expect(container).toHaveTextContent(`@[y](user:${TARAS_ID})`)
    })

    test('does not turn an escaped at sign or a bare user link into a mention', () => {
      renderWithDirectory(`\\@[x](user:${OLENA_ID}) and [y](user:${TARAS_ID})`)

      expect(screen.queryByText('@Олена')).toBeNull()
      expect(screen.queryByText('@Тарас')).toBeNull()
    })

    test('still shows raw html as text next to a mention', () => {
      const { container } = renderWithDirectory(`<b>raw</b> @[x](user:${OLENA_ID})`)

      expect(container.querySelector('b')).toBeNull()
      expect(screen.getByText('@Олена')).toBeVisible()
    })
  })
})
