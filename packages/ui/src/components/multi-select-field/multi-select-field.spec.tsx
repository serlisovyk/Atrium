import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { useState } from 'react'
import { describe, expect, test, vi } from 'vitest'
import type { MultiSelectFieldProps } from '../../types'
import { MultiSelectField } from './multi-select-field'

const OPTIONS = [
  { value: 'bug', text: 'bug' },
  { value: 'design', text: 'design' },
  { value: 'docs', text: 'docs' },
]

type Props = Partial<MultiSelectFieldProps>

function Harness({ value: initial = [], onChange, ...rest }: Props) {
  const [value, setValue] = useState<readonly string[]>(initial)

  return (
    <MultiSelectField
      label="Labels"
      options={OPTIONS}
      emptyText="Nothing found"
      removeText={(text) => `Remove ${text}`}
      {...rest}
      value={value}
      onChange={(next) => {
        setValue(next)
        onChange?.(next)
      }}
    />
  )
}

function renderField(props: Props = {}) {
  render(<Harness {...props} />)

  return screen.getByRole('combobox', { name: 'Labels' })
}

function openField(props: Props = {}) {
  const input = renderField(props)

  fireEvent.click(input)

  return input
}

function optionNames() {
  return screen
    .queryAllByRole('option', { hidden: true })
    .map(({ textContent }) => textContent)
}

describe('MultiSelectField', () => {
  test('is a combobox with a visible label that controls a multiselectable listbox', () => {
    const input = renderField()

    const listbox = screen.getByRole('listbox', { hidden: true })

    expect(input).toHaveAttribute('aria-autocomplete', 'list')
    expect(input).toHaveAttribute('aria-expanded', 'false')
    expect(input).toHaveAttribute('aria-controls', listbox.id)
    expect(listbox).toHaveAttribute('aria-multiselectable', 'true')
  })

  test('chooses the side of the list anew when it is opened again', async () => {
    const input = openField()
    const list = screen.getByRole('listbox', { hidden: true }).closest('[popover]')

    if (!(list instanceof HTMLElement)) throw new Error('the list is not rendered')

    await waitFor(() => expect(list.dataset.placement).toBe('bottom-start'))
    list.dataset.placement = 'top-start'
    fireEvent.keyDown(input, { key: 'Escape' })
    fireEvent.keyDown(input, { key: 'ArrowDown' })

    await waitFor(() => expect(list.dataset.placement).toBe('bottom-start'))
  })

  test('shows the chosen items as chips, in the order of the value', () => {
    renderField({ value: ['docs', 'bug'] })

    expect(
      screen
        .getAllByRole('button')
        .map((button) => button.getAttribute('aria-label')),
    ).toEqual(['Remove docs', 'Remove bug'])
  })

  test('skips a chosen value that has no option', () => {
    renderField({ value: ['gone', 'bug'] })

    expect(screen.queryByRole('button', { name: 'Remove gone' })).toBeNull()
    expect(screen.getByRole('button', { name: 'Remove bug' })).toBeVisible()
  })

  test('opens on click and marks the chosen options', () => {
    const input = openField({ value: ['design'] })

    expect(input).toHaveAttribute('aria-expanded', 'true')
    expect(optionNames()).toEqual(['bug', 'design', 'docs'])
    expect(
      screen
        .getAllByRole('option')
        .map((option) => option.getAttribute('aria-selected')),
    ).toEqual(['false', 'true', 'false'])
  })

  test('keeps the text of an option in its own element and the check mark outside it', () => {
    openField({ value: ['design'] })

    const bug = screen.getByRole('option', { name: 'bug' })
    const design = screen.getByRole('option', { name: 'design' })
    const text = within(design).getByText('design')

    expect(text).not.toBe(design)
    expect(design.querySelector('svg')).not.toBeNull()
    expect(text.querySelector('svg')).toBeNull()
    expect(bug.querySelector('svg')).toBeNull()
  })

  test('keeps the custom content of an option in the text element, apart from the check mark', () => {
    openField({
      value: ['bug'],
      options: [{ value: 'bug', text: 'bug', content: <b>Bug label</b> }],
    })

    const option = screen.getByRole('option')
    const content = within(option).getByText('Bug label')
    const text = content.parentElement

    expect(text).not.toBe(option)
    expect(text?.querySelector('svg')).toBeNull()
    expect(option.querySelector('svg')).not.toBeNull()
  })

  test('shows an arrow that assistive technology skips', () => {
    const input = renderField()

    const arrow = input.parentElement?.querySelector('svg')

    expect(arrow).toHaveAttribute('aria-hidden', 'true')
  })

  test('chooses an option on click and keeps the list open', () => {
    const onChange = vi.fn()
    const input = openField({ onChange })

    fireEvent.click(screen.getByRole('option', { name: 'design' }))

    expect(onChange).toHaveBeenLastCalledWith(['design'])
    expect(input).toHaveAttribute('aria-expanded', 'true')
    expect(screen.getByRole('button', { name: 'Remove design' })).toBeVisible()
  })

  test('clears a chosen option on click', () => {
    const onChange = vi.fn()

    openField({ value: ['bug', 'docs'], onChange })
    fireEvent.click(screen.getByRole('option', { name: 'bug' }))

    expect(onChange).toHaveBeenLastCalledWith(['docs'])
  })

  test('clears an item with the remove button of its chip', () => {
    const onChange = vi.fn()

    renderField({ value: ['bug', 'docs'], onChange })
    fireEvent.click(screen.getByRole('button', { name: 'Remove bug' }))

    expect(onChange).toHaveBeenLastCalledWith(['docs'])
  })

  test('filters the options by the typed text, ignoring case', () => {
    const input = renderField()

    fireEvent.change(input, { target: { value: 'DE' } })

    expect(input).toHaveAttribute('aria-expanded', 'true')
    expect(optionNames()).toEqual(['design'])
  })

  test('says so when nothing matches', () => {
    const input = renderField()

    fireEvent.change(input, { target: { value: 'zzz' } })

    expect(screen.queryAllByRole('option')).toHaveLength(0)
    expect(screen.getByText('Nothing found')).toBeVisible()
  })

  test('clears the typed text after an option is chosen', () => {
    const input = renderField()

    fireEvent.change(input, { target: { value: 'des' } })
    fireEvent.click(screen.getByRole('option', { name: 'design' }))

    expect(input).toHaveValue('')
    expect(optionNames()).toEqual(['bug', 'design', 'docs'])
  })

  describe('keyboard', () => {
    test('ArrowDown opens the list on the first option and moves down, wrapping', () => {
      const input = renderField()

      fireEvent.keyDown(input, { key: 'ArrowDown' })

      const [first, second, third] = screen.getAllByRole('option')

      expect(input).toHaveAttribute('aria-expanded', 'true')
      expect(input).toHaveAttribute('aria-activedescendant', first?.id)

      fireEvent.keyDown(input, { key: 'ArrowDown' })
      expect(input).toHaveAttribute('aria-activedescendant', second?.id)

      fireEvent.keyDown(input, { key: 'ArrowDown' })
      fireEvent.keyDown(input, { key: 'ArrowDown' })
      expect(input).toHaveAttribute('aria-activedescendant', first?.id)

      fireEvent.keyDown(input, { key: 'ArrowUp' })
      expect(input).toHaveAttribute('aria-activedescendant', third?.id)
    })

    test('keeps the focus in the input while the active option moves', () => {
      const input = renderField()

      input.focus()
      fireEvent.keyDown(input, { key: 'ArrowDown' })
      fireEvent.keyDown(input, { key: 'ArrowDown' })

      expect(input).toHaveFocus()
    })

    test('Enter chooses and clears the active option', () => {
      const onChange = vi.fn()
      const input = renderField({ onChange })

      fireEvent.keyDown(input, { key: 'ArrowDown' })
      fireEvent.keyDown(input, { key: 'ArrowDown' })
      fireEvent.keyDown(input, { key: 'Enter' })

      expect(onChange).toHaveBeenLastCalledWith(['design'])

      fireEvent.keyDown(input, { key: 'Enter' })

      expect(onChange).toHaveBeenLastCalledWith([])
    })

    test('typing then Enter chooses the first match', () => {
      const onChange = vi.fn()
      const input = renderField({ onChange })

      fireEvent.change(input, { target: { value: 'doc' } })
      fireEvent.keyDown(input, { key: 'Enter' })

      expect(onChange).toHaveBeenLastCalledWith(['docs'])
    })

    test('Escape closes the list and is not left to the dialog around it', () => {
      const input = openField()

      const isNotPrevented = fireEvent.keyDown(input, { key: 'Escape' })

      expect(isNotPrevented).toBe(false)
      expect(input).toHaveAttribute('aria-expanded', 'false')
    })

    test('Escape with the list closed is left to the browser', () => {
      const input = renderField()

      const isNotPrevented = fireEvent.keyDown(input, { key: 'Escape' })

      expect(isNotPrevented).toBe(true)
    })

    test('Backspace in an empty input clears the last chosen item', () => {
      const onChange = vi.fn()
      const input = renderField({ value: ['bug', 'docs'], onChange })

      fireEvent.keyDown(input, { key: 'Backspace' })

      expect(onChange).toHaveBeenLastCalledWith(['bug'])
    })

    test('Backspace in a typed text only deletes a character', () => {
      const onChange = vi.fn()
      const input = renderField({ value: ['bug'], onChange })

      fireEvent.change(input, { target: { value: 'd' } })
      fireEvent.keyDown(input, { key: 'Backspace' })

      expect(onChange).not.toHaveBeenCalled()
    })
  })

  describe('the create action', () => {
    function renderCreatable(onCreate = vi.fn()) {
      const input = renderField({
        onCreate,
        createText: (text) => `Create "${text}"`,
      })

      return { input, onCreate }
    }

    test('is the last row when no option has exactly the typed text', () => {
      const { input } = renderCreatable()

      fireEvent.change(input, { target: { value: 'de' } })

      expect(optionNames()).toEqual(['design', 'Create "de"'])
    })

    test('is not offered for an exact match, ignoring case and spaces around', () => {
      const { input } = renderCreatable()

      fireEvent.change(input, { target: { value: ' BUG ' } })

      expect(optionNames()).toEqual(['bug'])
    })

    test('is not offered without text', () => {
      const { input } = renderCreatable()

      fireEvent.click(input)

      expect(optionNames()).toEqual(['bug', 'design', 'docs'])
    })

    test('is not offered without an onCreate', () => {
      const input = renderField()

      fireEvent.change(input, { target: { value: 'perf' } })

      expect(optionNames()).toEqual([])
    })

    test('calls onCreate with the trimmed text on click and clears the text after it resolves', async () => {
      const { input, onCreate } = renderCreatable(vi.fn().mockResolvedValue(null))

      fireEvent.change(input, { target: { value: '  perf ' } })
      fireEvent.click(screen.getByRole('option', { name: 'Create "perf"' }))

      expect(onCreate).toHaveBeenCalledWith('perf')
      await waitFor(() => expect(input).toHaveValue(''))
    })

    test('is reached with the arrows and run with Enter', () => {
      const { input, onCreate } = renderCreatable()

      fireEvent.change(input, { target: { value: 'perf' } })
      fireEvent.keyDown(input, { key: 'Enter' })

      expect(onCreate).toHaveBeenCalledWith('perf')
    })

    test('is not offered again while it runs', async () => {
      const { promise, resolve } = Promise.withResolvers<null>()
      const { input, onCreate } = renderCreatable(vi.fn(() => promise))

      fireEvent.change(input, { target: { value: 'perf' } })
      fireEvent.keyDown(input, { key: 'Enter' })
      fireEvent.keyDown(input, { key: 'Enter' })

      expect(onCreate).toHaveBeenCalledOnce()
      expect(optionNames()).toEqual([])

      resolve(null)

      await waitFor(() => expect(input).toHaveValue(''))
    })
  })

  describe('the limit', () => {
    test('disables the unchosen options and says why', () => {
      const onChange = vi.fn()

      openField({ value: ['bug'], max: 1, limitText: 'At most 1', onChange })

      const chosen = screen.getByRole('option', { name: 'bug' })
      const other = screen.getByRole('option', { name: 'design' })

      expect(chosen).not.toHaveAttribute('aria-disabled')
      expect(other).toHaveAttribute('aria-disabled', 'true')
      expect(screen.getByText('At most 1')).toBeVisible()

      fireEvent.click(other)

      expect(onChange).not.toHaveBeenCalled()
    })

    test('still clears a chosen option at the limit', () => {
      const onChange = vi.fn()

      openField({ value: ['bug'], max: 1, onChange })
      fireEvent.click(screen.getByRole('option', { name: 'bug' }))

      expect(onChange).toHaveBeenLastCalledWith([])
    })

    test('does not offer the create action at the limit', () => {
      const input = renderField({
        value: ['bug'],
        max: 1,
        onCreate: vi.fn(),
        createText: (text) => `Create "${text}"`,
      })

      fireEvent.change(input, { target: { value: 'perf' } })

      expect(optionNames()).toEqual([])
    })
  })

  describe('disabled', () => {
    test('disables the input, keeps the chips without remove buttons and never opens', () => {
      const input = renderField({ value: ['bug'], disabled: true })

      fireEvent.click(input)
      fireEvent.keyDown(input, { key: 'ArrowDown' })

      expect(input).toBeDisabled()
      expect(input).toHaveAttribute('aria-expanded', 'false')
      expect(screen.getByText('bug', { ignore: '[role=listbox] *' })).toBeVisible()
      expect(screen.queryByRole('button')).toBeNull()
    })
  })

  describe('busy', () => {
    test('ignores choosing, clearing and Backspace', () => {
      const onChange = vi.fn()
      const input = openField({ value: ['bug'], isBusy: true, onChange })

      fireEvent.click(screen.getByRole('option', { name: 'design' }))
      fireEvent.click(screen.getByRole('button', { name: 'Remove bug' }))
      fireEvent.keyDown(input, { key: 'Backspace' })

      expect(onChange).not.toHaveBeenCalled()
      expect(input).toHaveAttribute('aria-busy', 'true')
    })
  })

  test('describes the input by its hint and marks an error', () => {
    const input = renderField({ hint: 'Pick some', error: 'Could not save' })

    expect(input).toHaveAttribute('aria-invalid', 'true')
    expect(input).toHaveAccessibleDescription('Pick some Could not save')
    expect(screen.getByRole('alert')).toHaveTextContent('Could not save')
  })

  test('closes when the focus leaves the field', () => {
    const input = openField()

    fireEvent.blur(input, { relatedTarget: document.body })

    expect(input).toHaveAttribute('aria-expanded', 'false')
  })

  test('describes the input by the element of the caller as well', () => {
    render(
      <>
        <p id="note">A note</p>
        <Harness hint="Pick some" describedBy="note" />
      </>,
    )

    expect(
      screen.getByRole('combobox', { name: 'Labels' }),
    ).toHaveAccessibleDescription('A note Pick some')
  })

  test('marks the input that takes the focus of a dialog', () => {
    const input = renderField({ isAutoFocus: true })

    expect(input).toHaveAttribute('data-autofocus')
  })

  test('hands its input to the inputRef of the caller', () => {
    const inputRef = vi.fn()

    const input = renderField({ inputRef })

    expect(inputRef).toHaveBeenCalledWith(input)
  })

  test('tells the caller about a blur only when the focus leaves the field', () => {
    const onBlur = vi.fn()

    const input = renderField({ value: ['bug'], onBlur })

    fireEvent.blur(input, {
      relatedTarget: screen.getByRole('button', { name: 'Remove bug' }),
    })

    expect(onBlur).not.toHaveBeenCalled()

    fireEvent.blur(input, { relatedTarget: document.body })

    expect(onBlur).toHaveBeenCalledTimes(1)
  })

  test('shows the placeholder only while nothing is chosen', () => {
    const { unmount } = render(<Harness placeholder="Add a label" />)

    expect(screen.getByPlaceholderText('Add a label')).toBeVisible()

    unmount()
    render(<Harness placeholder="Add a label" value={['bug']} />)

    expect(screen.queryByPlaceholderText('Add a label')).toBeNull()
  })
})
