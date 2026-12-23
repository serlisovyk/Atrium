import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { useState } from 'react'
import { afterEach, describe, expect, test, vi } from 'vitest'
import type { ComboboxFieldProps } from '../../types'
import { ComboboxField } from './combobox-field'

const OPTIONS = [
  { value: '15', label: '15 хв' },
  { value: '30', label: '30 хв' },
  { value: '60', label: '1 г' },
  { value: '120', label: '2 г' },
  { value: '240', label: '4 г' },
  { value: '480', label: '8 г' },
]

interface Props extends Partial<ComboboxFieldProps> {
  initial?: string
}

function Harness({ initial = '', onChange, ...rest }: Props) {
  const [value, setValue] = useState(initial)

  return (
    <ComboboxField
      label="Estimate"
      options={OPTIONS}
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

  return screen.getByRole('combobox', { name: 'Estimate' })
}

function optionNames() {
  return screen
    .queryAllByRole('option', { hidden: true })
    .map(({ textContent }) => textContent)
}

function placeField(input: HTMLElement) {
  vi.spyOn(document.documentElement, 'clientWidth', 'get').mockReturnValue(1024)
  vi.spyOn(document.documentElement, 'clientHeight', 'get').mockReturnValue(768)

  const control = input.parentElement ?? input

  vi.spyOn(control, 'getBoundingClientRect').mockReturnValue(
    new DOMRect(100, 400, 200, 40),
  )
}

function type(input: HTMLElement, text: string) {
  fireEvent.change(input, { target: { value: text } })
}

describe('ComboboxField', () => {
  afterEach(() => vi.restoreAllMocks())

  test('is a combobox with a visible label that controls a listbox', () => {
    const input = renderField()

    const listbox = screen.getByRole('listbox', { hidden: true })

    expect(input).toHaveAttribute('aria-autocomplete', 'list')
    expect(input).toHaveAttribute('aria-expanded', 'false')
    expect(input).toHaveAttribute('aria-controls', listbox.id)
  })

  test('shows an arrow that assistive technology skips', () => {
    const input = renderField()

    expect(input.parentElement?.querySelector('svg')).toHaveAttribute(
      'aria-hidden',
      'true',
    )
  })

  test('keeps the side of the list while no option matches for a while', async () => {
    const input = renderField()
    const listbox = screen.getByRole('listbox', { hidden: true })
    placeField(input)

    fireEvent.focus(input)
    await waitFor(() => expect(listbox.dataset.placement).toBe('bottom-start'))
    listbox.dataset.placement = 'top-start'
    type(input, 'zzz')
    type(input, '')
    await act(() => Promise.resolve())

    await waitFor(() => expect(listbox.style.top).toBe('396px'))
    expect(listbox.dataset.placement).toBe('top-start')
  })

  test('chooses the side of the list anew when it is opened again', async () => {
    const input = renderField()
    const listbox = screen.getByRole('listbox', { hidden: true })
    placeField(input)

    fireEvent.focus(input)
    await waitFor(() => expect(listbox.dataset.placement).toBe('bottom-start'))
    listbox.dataset.placement = 'top-start'
    fireEvent.keyDown(input, { key: 'Escape' })
    fireEvent.keyDown(input, { key: 'ArrowDown' })

    await waitFor(() => expect(listbox.dataset.placement).toBe('bottom-start'))
  })

  test('opens with all the options on focus', () => {
    const input = renderField()

    fireEvent.focus(input)

    expect(input).toHaveAttribute('aria-expanded', 'true')
    expect(optionNames()).toEqual(['15 хв', '30 хв', '1 г', '2 г', '4 г', '8 г'])
  })

  test('shows all the options on focus even when the text matches only one', () => {
    const input = renderField({ initial: '1 г' })

    fireEvent.focus(input)

    expect(optionNames()).toHaveLength(6)
  })

  test('opens again on a click after it was closed', () => {
    const input = renderField()

    fireEvent.focus(input)
    fireEvent.keyDown(input, { key: 'Escape' })
    fireEvent.click(input)

    expect(input).toHaveAttribute('aria-expanded', 'true')
  })

  test('filters the options by the typed text, ignoring case', () => {
    const input = renderField()

    fireEvent.focus(input)
    type(input, 'Г')

    expect(optionNames()).toEqual(['1 г', '2 г', '4 г', '8 г'])
  })

  test('matches a part of a label, not only its start', () => {
    const input = renderField()

    type(input, ' хв')

    expect(optionNames()).toEqual(['15 хв', '30 хв'])
  })

  test('shows all the options again when the text is cleared', () => {
    const input = renderField()

    type(input, '2')
    type(input, '')

    expect(optionNames()).toHaveLength(6)
  })

  test('hides the list when nothing matches, with no row about it', () => {
    const input = renderField()

    type(input, 'zzz')

    expect(input).toHaveAttribute('aria-expanded', 'false')
    expect(input).not.toHaveAttribute('aria-activedescendant')
    expect(screen.queryAllByRole('option', { hidden: true })).toHaveLength(0)
    expect(screen.queryByText(/./, { selector: 'p' })).toBeNull()
  })

  test('opens the list again when the text starts to match', () => {
    const input = renderField()

    type(input, 'zzz')
    type(input, '30')

    expect(input).toHaveAttribute('aria-expanded', 'true')
    expect(optionNames()).toEqual(['30 хв'])
  })

  test('writes the label of a clicked option, closes the list and keeps the focus', () => {
    const onChange = vi.fn()
    const input = renderField({ onChange })

    act(() => input.focus())
    fireEvent.click(screen.getByRole('option', { name: '2 г' }))

    expect(onChange).toHaveBeenLastCalledWith('2 г')
    expect(input).toHaveValue('2 г')
    expect(input).toHaveAttribute('aria-expanded', 'false')
    expect(input).toHaveFocus()
  })

  test('keeps the own text without a choice', () => {
    const onChange = vi.fn()
    const input = renderField({ onChange })

    type(input, '1г 45хв')

    expect(onChange).toHaveBeenLastCalledWith('1г 45хв')
    expect(input).toHaveValue('1г 45хв')
  })

  test('marks the option that equals the text', () => {
    renderField({ initial: '1 г' })

    fireEvent.focus(screen.getByRole('combobox'))

    expect(
      screen
        .getAllByRole('option')
        .map((option) => option.getAttribute('aria-selected')),
    ).toEqual(['false', 'false', 'true', 'false', 'false', 'false'])
  })

  describe('keyboard', () => {
    test('highlights no option until a key moves to one', () => {
      const input = renderField()

      fireEvent.focus(input)

      expect(input).not.toHaveAttribute('aria-activedescendant')
    })

    test('ArrowDown moves the highlight down, wrapping', () => {
      const input = renderField()

      fireEvent.focus(input)
      fireEvent.keyDown(input, { key: 'ArrowDown' })

      const options = screen.getAllByRole('option')

      expect(input).toHaveAttribute('aria-activedescendant', options[0]?.id)

      fireEvent.keyDown(input, { key: 'ArrowDown' })
      expect(input).toHaveAttribute('aria-activedescendant', options[1]?.id)

      for (let step = 0; step < 5; step += 1) {
        fireEvent.keyDown(input, { key: 'ArrowDown' })
      }

      expect(input).toHaveAttribute('aria-activedescendant', options[0]?.id)
    })

    test('ArrowUp moves the highlight up, wrapping from none to the last', () => {
      const input = renderField()

      fireEvent.focus(input)
      fireEvent.keyDown(input, { key: 'ArrowUp' })

      const options = screen.getAllByRole('option')

      expect(input).toHaveAttribute('aria-activedescendant', options.at(-1)?.id)
    })

    test('ArrowDown opens a closed list', () => {
      const input = renderField()

      const isNotPrevented = fireEvent.keyDown(input, { key: 'ArrowDown' })

      expect(isNotPrevented).toBe(false)
      expect(input).toHaveAttribute('aria-expanded', 'true')
    })

    test('keeps the focus in the input while the highlight moves', () => {
      const input = renderField()

      input.focus()
      fireEvent.keyDown(input, { key: 'ArrowDown' })
      fireEvent.keyDown(input, { key: 'ArrowDown' })

      expect(input).toHaveFocus()
    })

    test('the arrows and Enter choose the fourth option, 2 г', () => {
      const onChange = vi.fn()
      const input = renderField({ onChange })

      fireEvent.focus(input)
      fireEvent.keyDown(input, { key: 'ArrowDown' })
      fireEvent.keyDown(input, { key: 'ArrowDown' })
      fireEvent.keyDown(input, { key: 'ArrowDown' })
      fireEvent.keyDown(input, { key: 'ArrowDown' })

      const isNotPrevented = fireEvent.keyDown(input, { key: 'Enter' })

      expect(isNotPrevented).toBe(false)
      expect(onChange).toHaveBeenLastCalledWith('2 г')
      expect(input).toHaveValue('2 г')
      expect(input).toHaveAttribute('aria-expanded', 'false')
    })

    test('resets the highlight when the text changes', () => {
      const input = renderField()

      fireEvent.focus(input)
      fireEvent.keyDown(input, { key: 'ArrowDown' })
      type(input, '1')

      expect(input).not.toHaveAttribute('aria-activedescendant')
    })

    test('Enter with no highlight keeps the text, closes the list and is left to the form', () => {
      const onChange = vi.fn()
      const input = renderField({ onChange })

      type(input, '1г 45хв')
      onChange.mockClear()

      const isNotPrevented = fireEvent.keyDown(input, { key: 'Enter' })

      expect(isNotPrevented).toBe(true)
      expect(onChange).not.toHaveBeenCalled()
      expect(input).toHaveValue('1г 45хв')
      expect(input).toHaveAttribute('aria-expanded', 'false')
    })

    test('Enter with the list closed is left to the form', () => {
      const input = renderField()

      expect(fireEvent.keyDown(input, { key: 'Enter' })).toBe(true)
    })

    test('Escape closes the list, keeps the text and is not left to a dialog around it', () => {
      const input = renderField()

      type(input, '3')

      const isNotPrevented = fireEvent.keyDown(input, { key: 'Escape' })

      expect(isNotPrevented).toBe(false)
      expect(input).toHaveAttribute('aria-expanded', 'false')
      expect(input).toHaveValue('3')
    })

    test('Escape with the list closed is left to the browser', () => {
      const input = renderField()

      expect(fireEvent.keyDown(input, { key: 'Escape' })).toBe(true)
    })
  })

  test('highlights an option under the mouse and chooses it by a click', () => {
    const input = renderField()

    fireEvent.focus(input)

    const option = screen.getByRole('option', { name: '4 г' })

    fireEvent.mouseMove(option)

    expect(input).toHaveAttribute('aria-activedescendant', option.id)
  })

  test('closes the list and calls onBlur when the focus leaves the field', () => {
    const onBlur = vi.fn()
    const input = renderField({ onBlur })

    fireEvent.focus(input)
    fireEvent.blur(input)

    expect(input).toHaveAttribute('aria-expanded', 'false')
    expect(onBlur).toHaveBeenCalledOnce()
  })

  test('hands the input to inputRef', () => {
    const inputRef = vi.fn()

    const input = renderField({ inputRef })

    expect(inputRef).toHaveBeenCalledWith(input)
  })

  describe('onChoose', () => {
    test('gets the option on a click and on Enter, not on typing', () => {
      const onChoose = vi.fn()
      const input = renderField({ onChoose })

      type(input, '2')

      expect(onChoose).not.toHaveBeenCalled()

      fireEvent.click(screen.getByRole('option', { name: '2 г', hidden: true }))

      expect(onChoose).toHaveBeenLastCalledWith({ value: '120', label: '2 г' })

      fireEvent.focus(input)
      fireEvent.keyDown(input, { key: 'ArrowDown' })
      fireEvent.keyDown(input, { key: 'Enter' })

      expect(onChoose).toHaveBeenCalledTimes(2)
    })
  })

  describe('onKeyDown', () => {
    test('gets the keys the field leaves unhandled', () => {
      const onKeyDown = vi.fn()
      const input = renderField({ onKeyDown })

      fireEvent.keyDown(input, { key: 'Enter' })

      expect(onKeyDown).toHaveBeenCalledTimes(1)

      type(input, '1г 45хв')
      fireEvent.keyDown(input, { key: 'Enter' })

      expect(onKeyDown).toHaveBeenCalledTimes(2)

      type(input, '3')
      fireEvent.keyDown(input, { key: 'Escape' })

      expect(onKeyDown).toHaveBeenCalledTimes(2)

      fireEvent.keyDown(input, { key: 'Escape' })

      expect(onKeyDown).toHaveBeenCalledTimes(3)
    })

    test('does not get a key that chose an option', () => {
      const onKeyDown = vi.fn()
      const input = renderField({ onKeyDown })

      fireEvent.focus(input)
      fireEvent.keyDown(input, { key: 'ArrowDown' })
      fireEvent.keyDown(input, { key: 'Enter' })

      expect(onKeyDown).not.toHaveBeenCalled()
    })
  })

  describe('disabled', () => {
    test('disables the input and never opens the list', () => {
      const input = renderField({ disabled: true })

      fireEvent.focus(input)
      fireEvent.keyDown(input, { key: 'ArrowDown' })

      expect(input).toBeDisabled()
      expect(input).toHaveAttribute('aria-expanded', 'false')
    })
  })

  describe('hint and error', () => {
    test('ties the hint to the input', () => {
      const input = renderField({ hint: 'Like 1h 30m' })

      expect(input).toHaveAccessibleDescription('Like 1h 30m')
      expect(input).not.toHaveAttribute('aria-invalid')
    })

    test('announces the error and marks the input invalid', () => {
      const input = renderField({ error: 'Not a duration' })

      expect(input).toHaveAttribute('aria-invalid', 'true')
      expect(input).toHaveAccessibleDescription('Not a duration')
      expect(screen.getByRole('alert')).toHaveTextContent('Not a duration')
    })

    test('keeps the description of the caller along with the hint and the error', () => {
      const input = renderField({
        describedBy: 'outside',
        hint: 'Hint',
        error: 'Error',
      })

      const ids = input.getAttribute('aria-describedby')?.split(' ')

      expect(ids?.[0]).toBe('outside')
      expect(ids).toHaveLength(3)
    })
  })
})
