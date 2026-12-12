import { fireEvent, render, screen, within } from '@testing-library/react'
import { describe, expect, test, vi } from 'vitest'
import type { BarChartProps } from '../../types'
import { BarChart } from './bar-chart'

const PROPS: BarChartProps = {
  label: 'Velocity',
  labels: ['Sprint 1', 'Sprint 2', 'Sprint 3'],
  series: [
    { name: 'At start', values: [8, 6, 10], tone: 'primary' },
    { name: 'Completed', values: [4, 6, 0], tone: 'secondary' },
  ],
  xAxisLabel: 'Sprint',
  yAxisLabel: 'Points',
}

function getBars(container: HTMLElement) {
  return [...container.querySelectorAll('rect[data-bar]')]
}

function getHeight(bar: Element) {
  return Number(bar.getAttribute('height'))
}

function pick<Item>(items: readonly Item[], index: number) {
  const item = items[index]

  if (item === undefined) throw new Error(`no item at ${index}`)

  return item
}

function getParent(element: HTMLElement) {
  if (!element.parentElement) throw new Error('no parent')

  return element.parentElement
}

function getOpenTooltip() {
  const tooltips = screen.getAllByRole('tooltip', { hidden: true })

  const open = tooltips.find((tooltip) => tooltip.hasAttribute('data-popover-open'))

  if (!open) throw new Error('no tooltip is open')

  return open
}

describe('BarChart', () => {
  test('draws a bar per series and label', () => {
    const { container } = render(<BarChart {...PROPS} />)

    expect(getBars(container)).toHaveLength(6)
  })

  test('sizes the bars by their values', () => {
    const { container } = render(<BarChart {...PROPS} />)

    const [atStart1, completed1, atStart2, completed2, atStart3, completed3] =
      getBars(container).map(getHeight)

    expect((atStart1 ?? 0) / (completed1 ?? 1)).toBeCloseTo(2)
    expect(atStart2).toBe(completed2)
    expect(atStart3).toBeGreaterThan(atStart1 ?? 0)
    expect(completed3).toBe(0)
  })

  test('titles both axes and the legend names every series and the reference', () => {
    render(
      <BarChart
        {...PROPS}
        reference={{ name: 'Average of the last 3', value: 5 }}
      />,
    )

    const legend = screen.getByRole('list', { name: 'Velocity' })

    expect(screen.getByText('Points')).toBeInTheDocument()
    expect(within(legend).getByText('At start')).toBeInTheDocument()
    expect(within(legend).getByText('Completed')).toBeInTheDocument()
    expect(within(legend).getByText('Average of the last 3')).toBeInTheDocument()
  })

  test('draws the reference line at its value', () => {
    const { container } = render(
      <BarChart {...PROPS} reference={{ name: 'Average', value: 5 }} />,
    )

    expect(container.querySelector('line[data-reference]')).toBeInTheDocument()
  })

  test('has a table for a screen reader that matches the data', () => {
    render(<BarChart {...PROPS} reference={{ name: 'Average', value: 5 }} />)

    const table = screen.getByRole('table', { name: 'Velocity' })

    const headers = within(table)
      .getAllByRole('columnheader')
      .map(({ textContent }) => textContent)

    const rows = within(table).getAllByRole('row')

    expect(headers).toEqual(['Sprint', 'At start', 'Completed'])
    expect(rows).toHaveLength(5)
    expect(within(pick(rows, 1)).getAllByRole('cell')).toHaveLength(2)
    expect(rows[1]).toHaveTextContent('Sprint 1')
    expect(rows[1]).toHaveTextContent('8')
    expect(rows[1]).toHaveTextContent('4')
    expect(rows[3]).toHaveTextContent('Sprint 3100')
    expect(rows[4]).toHaveTextContent('Average5')
  })

  test('shows a dash for a value that is missing', () => {
    render(
      <BarChart
        {...PROPS}
        series={[{ name: 'Completed', values: [4, null, 1], tone: 'primary' }]}
      />,
    )

    expect(screen.getAllByRole('row')[2]).toHaveTextContent('Sprint 2—')
  })

  test('draws nothing but the axes and an empty table without data', () => {
    const { container } = render(
      <BarChart
        {...PROPS}
        labels={[]}
        series={[{ name: 'Series', values: [], tone: 'primary' }]}
      />,
    )

    expect(getBars(container)).toHaveLength(0)
    expect(container.innerHTML).not.toContain('NaN')
    expect(screen.getAllByRole('row')).toHaveLength(1)
  })

  test('centres a single sprint', () => {
    const { container } = render(
      <BarChart
        {...PROPS}
        labels={['Sprint 1']}
        series={[{ name: 'Completed', values: [3], tone: 'primary' }]}
      />,
    )

    expect(getBars(container)).toHaveLength(1)
    expect(container.innerHTML).not.toContain('NaN')
  })

  test('draws zeros without dividing by zero', () => {
    const { container } = render(
      <BarChart
        {...PROPS}
        series={[{ name: 'Completed', values: [0, 0, 0], tone: 'primary' }]}
      />,
    )

    expect(container.innerHTML).not.toContain('NaN')
    expect(container.innerHTML).not.toContain('Infinity')
  })

  test('skips x labels instead of letting them overlap', () => {
    const labels = Array.from({ length: 20 }, (_, index) => `S${index + 1}`)

    const { container } = render(
      <BarChart
        {...PROPS}
        labels={labels}
        series={[
          { name: 'Completed', values: labels.map(() => 1), tone: 'primary' },
        ]}
      />,
    )

    const shown = container.querySelectorAll('text[data-x-label]')

    expect(shown.length).toBeGreaterThan(0)
    expect(shown.length).toBeLessThan(20)
  })

  test('shows the values of a sprint in a tooltip on hover', () => {
    render(<BarChart {...PROPS} />)

    const column = screen.getByRole('img', { name: /Sprint 2/ })

    fireEvent.mouseEnter(getParent(column))

    const tooltip = getOpenTooltip()

    expect(tooltip).toHaveTextContent('Sprint 2')
    expect(tooltip).toHaveTextContent('At start: 6')
    expect(tooltip).toHaveTextContent('Completed: 6')
    expect(tooltip).toHaveAttribute('data-popover-open')
  })

  test('names a column by its values for a screen reader', () => {
    render(<BarChart {...PROPS} />)

    expect(
      screen.getByRole('img', { name: 'Sprint 3: At start 10, Completed 0' }),
    ).toBeInTheDocument()
  })

  test('is one tab stop and moves between the sprints with the arrows', () => {
    render(<BarChart {...PROPS} />)

    const columns = screen.getAllByRole('img')

    expect(columns.map((column) => column.tabIndex)).toEqual([0, -1, -1])

    columns[0]?.focus()
    fireEvent.keyDown(pick(columns, 0), { key: 'ArrowRight' })

    expect(columns[1]).toHaveFocus()
    expect(columns.map((column) => column.tabIndex)).toEqual([-1, 0, -1])

    fireEvent.keyDown(pick(columns, 1), { key: 'End' })

    expect(columns[2]).toHaveFocus()

    fireEvent.keyDown(pick(columns, 2), { key: 'Home' })

    expect(columns[0]).toHaveFocus()
  })

  test('shows the tooltip when a column gets the focus', () => {
    render(<BarChart {...PROPS} />)

    screen.getAllByRole('img')[1]?.focus()

    expect(getOpenTooltip()).toHaveTextContent('Sprint 2')
  })

  test('draws a column per label even when two labels are equal', () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined)

    const { container } = render(
      <BarChart
        {...PROPS}
        labels={['Sprint', 'Sprint', 'Sprint']}
        series={[{ name: 'Completed', values: [1, 2, 3], tone: 'primary' }]}
      />,
    )

    expect(screen.getAllByRole('img')).toHaveLength(3)
    expect(screen.getAllByRole('row')).toHaveLength(4)
    expect(container.querySelectorAll('g > rect[data-bar]')).toHaveLength(3)
    expect(error).not.toHaveBeenCalled()

    error.mockRestore()
  })
})
