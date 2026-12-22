import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { createRef, useState } from 'react'
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import type { DateFieldProps } from '../../types'
import { DateField } from './date-field'

const LABELS = {
  today: 'Today',
  tomorrow: 'Tomorrow',
  nextMonday: 'Next Monday',
  inOneWeek: 'In a week',
  clear: 'Clear',
  previousMonth: 'Previous month',
  nextMonth: 'Next month',
}

const SATURDAY = new Date(2026, 11, 12, 12)

interface Props extends Partial<DateFieldProps> {
  initial?: string
}

function Harness({ initial = '', onChange, ...rest }: Props) {
  const [value, setValue] = useState(initial)

  return (
    <DateField
      label="Deadline"
      locale="en"
      labels={LABELS}
      placeholder="Pick a date"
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

  return screen.getByRole('combobox', { name: 'Deadline' })
}

function openField(props: Props = {}) {
  const trigger = renderField(props)

  fireEvent.click(trigger)

  return trigger
}

function day(name: string) {
  return screen.getByRole('button', { name })
}

function press(
  key: string,
  target: Element = document.activeElement ?? document.body,
) {
  fireEvent.keyDown(target, { key })
}

describe('DateField', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(SATURDAY)
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  describe('the field', () => {
    test('shows the placeholder under the label when there is no date', () => {
      const trigger = renderField()

      expect(trigger).toHaveTextContent('Pick a date')
      expect(trigger).toHaveAttribute('aria-haspopup', 'dialog')
      expect(trigger).toHaveAttribute('aria-expanded', 'false')
    })

    test('shows the chosen date in the locale', () => {
      const trigger = renderField({ initial: '2026-12-14' })

      expect(trigger).toHaveTextContent('Dec 14, 2026')
    })

    test('writes the date in Ukrainian for the uk locale', () => {
      const trigger = renderField({ initial: '2026-12-14', locale: 'uk' })

      expect(trigger).toHaveTextContent('14 груд. 2026 р.')
    })

    test('treats a value that is not a real date as no date', () => {
      const trigger = renderField({ initial: '2026-02-30' })

      expect(trigger).toHaveTextContent('Pick a date')
    })

    test('is a combobox named by the label alone, the date is its value', () => {
      const trigger = renderField({ initial: '2026-12-14' })

      expect(trigger).toHaveAccessibleName('Deadline')
      expect(trigger).toHaveTextContent('Dec 14, 2026')
      expect(trigger).toHaveAttribute(
        'aria-controls',
        screen.getByRole('dialog', { hidden: true }).id,
      )
    })

    test('describes the button by the hint', () => {
      const trigger = renderField({ hint: 'When it is due' })

      expect(trigger).toHaveAccessibleDescription('When it is due')
    })

    test('marks the button invalid and announces the error', () => {
      const trigger = renderField({ error: 'Required' })

      expect(trigger).toHaveAttribute('aria-invalid', 'true')
      expect(trigger).toHaveAccessibleDescription('Required')
      expect(screen.getByRole('alert')).toHaveTextContent('Required')
    })

    test('forwards the button to buttonRef', () => {
      const buttonRef = createRef<HTMLButtonElement>()

      const trigger = renderField({
        buttonRef: (node) => {
          buttonRef.current = node
        },
      })

      expect(buttonRef.current).toBe(trigger)
    })

    test('does not open when disabled', () => {
      const trigger = renderField({ disabled: true })

      fireEvent.click(trigger)

      expect(trigger).toBeDisabled()
      expect(trigger).toHaveAttribute('aria-expanded', 'false')
    })
  })

  describe('the calendar', () => {
    test('opens on click as a dialog named by the label', () => {
      const trigger = openField()

      expect(trigger).toHaveAttribute('aria-expanded', 'true')
      expect(screen.getByRole('dialog', { name: 'Deadline' })).toBeVisible()
    })

    test('opens on the month of the chosen date with that day focused', () => {
      openField({ initial: '2027-02-10' })

      expect(screen.getByText('February 2027')).toBeVisible()
      expect(day('Wednesday, February 10, 2027')).toHaveFocus()
    })

    test('opens on today with today focused when there is no date', () => {
      openField()

      expect(screen.getByText('December 2026')).toBeVisible()
      expect(day('Saturday, December 12, 2026')).toHaveFocus()
    })

    test('has the days of the week from Monday', () => {
      openField()

      expect(
        screen.getAllByRole('columnheader').map(({ textContent }) => textContent),
      ).toEqual(['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'])
    })

    test('has the weekday names in Ukrainian from Monday', () => {
      openField({ locale: 'uk' })

      const headers = screen.getAllByRole('columnheader')

      expect(headers[0]).toHaveTextContent('пн')
      expect(headers[0]).toHaveAccessibleName('понеділок')
      expect(headers[6]).toHaveTextContent('нд')
    })

    test('lays the month in six weeks that start on Monday', () => {
      openField()

      const weeks = screen
        .getAllByRole('row')
        .slice(1)
        .map((row) => within(row).getAllByRole('button'))

      expect(weeks).toHaveLength(6)
      expect(weeks[0]?.[0]).toHaveAccessibleName('Monday, November 30, 2026')
      expect(weeks[5]?.[6]).toHaveAccessibleName('Sunday, January 10, 2027')
    })

    test('has the 29th of February in a leap year', () => {
      openField({ initial: '2028-02-10' })

      expect(day('Tuesday, February 29, 2028')).toHaveTextContent('29')
    })

    test('has no 29th of February in a common year', () => {
      openField({ initial: '2027-02-10' })

      expect(screen.queryByRole('button', { name: /February 29/ })).toBeNull()
      expect(day('Monday, March 1, 2027')).toBeVisible()
    })

    test('mutes the days of the neighbouring months', () => {
      openField()

      expect(day('Monday, November 30, 2026')).toHaveAttribute(
        'data-outside',
        'true',
      )
      expect(day('Tuesday, December 1, 2026')).not.toHaveAttribute('data-outside')
    })

    test('marks the chosen day and today apart', () => {
      openField({ initial: '2026-12-14' })

      expect(day('Monday, December 14, 2026').closest('td')).toHaveAttribute(
        'aria-selected',
        'true',
      )
      expect(day('Saturday, December 12, 2026')).toHaveAttribute(
        'aria-current',
        'date',
      )
      expect(day('Saturday, December 12, 2026').closest('td')).not.toHaveAttribute(
        'aria-selected',
        'true',
      )
    })

    test('has one tab stop, the day with the focus', () => {
      openField()

      const days = screen
        .getAllByRole('gridcell')
        .map((cell) => within(cell).getByRole('button'))

      expect(days).toHaveLength(42)
      expect(days.filter((button) => button.tabIndex === 0)).toEqual([
        day('Saturday, December 12, 2026'),
      ])
    })

    test('moves between months with the arrow buttons and announces the title', () => {
      openField()

      fireEvent.click(screen.getByRole('button', { name: 'Next month' }))
      expect(screen.getByText('January 2027')).toBeVisible()

      fireEvent.click(screen.getByRole('button', { name: 'Previous month' }))
      fireEvent.click(screen.getByRole('button', { name: 'Previous month' }))
      expect(screen.getByText('November 2026')).toBeVisible()
      expect(screen.getByText('November 2026')).toHaveAttribute(
        'aria-live',
        'polite',
      )
    })

    test('chooses a day by click, closes and returns the focus to the button', () => {
      const onChange = vi.fn()
      const trigger = openField({ onChange })

      fireEvent.click(day('Monday, December 14, 2026'))

      expect(onChange).toHaveBeenCalledWith('2026-12-14')
      expect(trigger).toHaveAttribute('aria-expanded', 'false')
      expect(trigger).toHaveFocus()
      expect(trigger).toHaveTextContent('Dec 14, 2026')
    })

    test('chooses a day of the neighbouring month', () => {
      const onChange = vi.fn()

      openField({ onChange })
      fireEvent.click(day('Monday, January 4, 2027'))

      expect(onChange).toHaveBeenCalledWith('2027-01-04')
    })

    test('closes when the focus leaves the field', () => {
      const trigger = openField()

      fireEvent.focusOut(day('Saturday, December 12, 2026'), {
        relatedTarget: document.body,
      })

      expect(trigger).toHaveAttribute('aria-expanded', 'false')
    })

    test('closes when the focus leaves the page, to the browser', () => {
      const trigger = openField()

      fireEvent.focusOut(day('Saturday, December 12, 2026'), { relatedTarget: null })

      expect(trigger).toHaveAttribute('aria-expanded', 'false')
    })

    test('keeps the focus in the field when the calendar itself is clicked', () => {
      openField()

      expect(screen.getByRole('dialog', { name: 'Deadline' })).toHaveAttribute(
        'tabindex',
        '-1',
      )
    })

    test('reports the blur when the focus leaves the field, not when it moves inside', () => {
      const onBlur = vi.fn()

      openField({ onBlur })
      fireEvent.focusOut(day('Saturday, December 12, 2026'), {
        relatedTarget: screen.getByRole('button', { name: 'Next month' }),
      })

      expect(onBlur).not.toHaveBeenCalled()

      fireEvent.focusOut(day('Saturday, December 12, 2026'), {
        relatedTarget: document.body,
      })

      expect(onBlur).toHaveBeenCalledTimes(1)
    })
  })

  describe('the quick buttons', () => {
    test.each([
      ['Today', '2026-12-12'],
      ['Tomorrow', '2026-12-13'],
      ['Next Monday', '2026-12-14'],
      ['In a week', '2026-12-19'],
    ])(
      '%s sets %s, closes and returns the focus to the button',
      (name, expected) => {
        const onChange = vi.fn()
        const trigger = openField({ onChange })

        fireEvent.click(screen.getByRole('button', { name }))

        expect(onChange).toHaveBeenCalledWith(expected)
        expect(trigger).toHaveAttribute('aria-expanded', 'false')
        expect(trigger).toHaveFocus()
      },
    )

    test('Next Monday is a week ahead when today is a Monday', () => {
      vi.setSystemTime(new Date(2026, 11, 14, 12))

      const onChange = vi.fn()

      openField({ onChange })
      fireEvent.click(screen.getByRole('button', { name: 'Next Monday' }))

      expect(onChange).toHaveBeenCalledWith('2026-12-21')
    })

    test('Clear removes the date', () => {
      const onChange = vi.fn()
      const trigger = openField({ initial: '2026-12-14', onChange })

      fireEvent.click(screen.getByRole('button', { name: 'Clear' }))

      expect(onChange).toHaveBeenCalledWith('')
      expect(trigger).toHaveTextContent('Pick a date')
    })

    test.each([
      ['just after local midnight', new Date(2026, 11, 14, 0, 30), '2026-12-14'],
      ['just before local midnight', new Date(2026, 11, 14, 23, 30), '2026-12-14'],
    ])(
      'Today is the local day %s, not shifted by the time zone',
      (_name, now, expected) => {
        vi.setSystemTime(now)

        const onChange = vi.fn()

        openField({ onChange })
        fireEvent.click(screen.getByRole('button', { name: 'Today' }))

        expect(onChange).toHaveBeenCalledWith(expected)
      },
    )
  })

  describe('the keyboard', () => {
    test.each([
      ['ArrowLeft', 'Friday, December 11, 2026'],
      ['ArrowRight', 'Sunday, December 13, 2026'],
      ['ArrowUp', 'Saturday, December 5, 2026'],
      ['ArrowDown', 'Saturday, December 19, 2026'],
      ['PageUp', 'Thursday, November 12, 2026'],
      ['PageDown', 'Tuesday, January 12, 2027'],
      ['Home', 'Monday, December 7, 2026'],
      ['End', 'Sunday, December 13, 2026'],
    ])('%s moves the focus to %s', (key, expected) => {
      openField()

      press(key)

      expect(day(expected)).toHaveFocus()
    })

    test('follows the focus into another month and shows it', () => {
      openField()

      press('PageDown')

      expect(screen.getByText('January 2027')).toBeVisible()

      press('ArrowLeft', day('Tuesday, January 12, 2027'))
      press('End')

      expect(day('Sunday, January 17, 2027')).toHaveFocus()
    })

    test('crosses the end of the year with the arrows', () => {
      openField({ initial: '2026-12-31' })

      press('ArrowRight')

      expect(screen.getByText('January 2027')).toBeVisible()
      expect(day('Friday, January 1, 2027')).toHaveFocus()
    })

    test('keeps the last day when PageDown lands in a shorter month', () => {
      openField({ initial: '2027-01-31' })

      press('PageDown')

      expect(day('Sunday, February 28, 2027')).toHaveFocus()
    })

    test('Enter chooses the focused day, closes and returns the focus', () => {
      const onChange = vi.fn()
      const trigger = openField({ onChange })

      press('ArrowRight')
      press('Enter')

      expect(onChange).toHaveBeenCalledWith('2026-12-13')
      expect(trigger).toHaveAttribute('aria-expanded', 'false')
      expect(trigger).toHaveFocus()
    })

    test('Space chooses the focused day too', () => {
      const onChange = vi.fn()

      openField({ onChange })
      press(' ')

      expect(onChange).toHaveBeenCalledWith('2026-12-12')
    })

    test('Escape closes without a change and returns the focus to the button', () => {
      const onChange = vi.fn()
      const trigger = openField({ initial: '2026-12-14', onChange })

      press('ArrowRight')
      press('Escape')

      expect(onChange).not.toHaveBeenCalled()
      expect(trigger).toHaveAttribute('aria-expanded', 'false')
      expect(trigger).toHaveFocus()
    })

    test('Escape works from the month buttons too', () => {
      const trigger = openField()

      press('Escape', screen.getByRole('button', { name: 'Next month' }))

      expect(trigger).toHaveFocus()
      expect(trigger).toHaveAttribute('aria-expanded', 'false')
    })

    test.each([
      ['ArrowDown', {}],
      ['Alt+ArrowDown', { altKey: true }],
    ])('%s on the field opens the calendar on the chosen day', (_name, keys) => {
      const trigger = renderField({ initial: '2026-12-14' })

      const isNotPrevented = fireEvent.keyDown(trigger, {
        key: 'ArrowDown',
        ...keys,
      })

      expect(isNotPrevented).toBe(false)
      expect(trigger).toHaveAttribute('aria-expanded', 'true')
      expect(day('Monday, December 14, 2026')).toHaveFocus()
    })

    test('ArrowDown on the field leaves an open calendar open', () => {
      const trigger = openField()

      press('ArrowDown', trigger)

      expect(trigger).toHaveAttribute('aria-expanded', 'true')
    })

    test.each([
      ['Ctrl', { ctrlKey: true }],
      ['Meta', { metaKey: true }],
      ['Shift', { shiftKey: true }],
    ])('ArrowDown with %s does not open the calendar', (_name, keys) => {
      const trigger = renderField()

      fireEvent.keyDown(trigger, { key: 'ArrowDown', ...keys })

      expect(trigger).toHaveAttribute('aria-expanded', 'false')
    })

    test('reopens on the chosen day after a move that was not chosen', () => {
      const trigger = openField({ initial: '2026-12-14' })

      press('PageDown')
      press('Escape')
      fireEvent.click(trigger)

      expect(screen.getByText('December 2026')).toBeVisible()
      expect(day('Monday, December 14, 2026')).toHaveFocus()
    })

    test('ignores the other keys', () => {
      openField()

      press('a')

      expect(day('Saturday, December 12, 2026')).toHaveFocus()
    })
  })

  test('a controlled value that changes outside shows in the button', () => {
    function Outside() {
      const [value, setValue] = useState('')

      return (
        <>
          <button type="button" onClick={() => setValue('2026-12-25')}>
            Set
          </button>
          <DateField
            label="Deadline"
            locale="en"
            labels={LABELS}
            value={value}
            onChange={setValue}
          />
        </>
      )
    }

    render(<Outside />)
    act(() => screen.getByRole('button', { name: 'Set' }).click())

    expect(screen.getByRole('combobox', { name: 'Deadline' })).toHaveTextContent(
      'Dec 25, 2026',
    )
  })
})
