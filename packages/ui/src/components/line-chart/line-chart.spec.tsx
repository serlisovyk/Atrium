import { fireEvent, render, screen, within } from '@testing-library/react'
import { describe, expect, test, vi } from 'vitest'
import type { LineChartProps } from '../../types'
import { LineChart } from './line-chart'

const PROPS: LineChartProps = {
  label: 'Burndown',
  labels: ['1 Dec', '2 Dec', '3 Dec', '4 Dec'],
  series: [
    { name: 'Remaining', values: [10, 7, 7, 2], tone: 'primary' },
    { name: 'Ideal', values: [10, 6.67, 3.33, 0], tone: 'muted', isDashed: true },
  ],
  xAxisLabel: 'Day',
  yAxisLabel: 'Points',
}

function getPaths(container: HTMLElement) {
  return [...container.querySelectorAll('path[data-series]')]
}

function toPoints(path: Element | undefined) {
  const numbers = (path?.getAttribute('d') ?? '').match(/-?\d+(?:\.\d+)?/g) ?? []

  return Array.from({ length: numbers.length / 2 }, (_, index) => ({
    x: Number(numbers[index * 2]),
    y: Number(numbers[index * 2 + 1]),
  }))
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

describe('LineChart', () => {
  test('draws a path per series with a point per day', () => {
    const { container } = render(<LineChart {...PROPS} />)

    const paths = getPaths(container)

    expect(paths).toHaveLength(2)
    expect(toPoints(paths[0])).toHaveLength(4)
  })

  test('places the points from the data: left to right, higher values higher', () => {
    const { container } = render(<LineChart {...PROPS} />)

    const [first, second, third, fourth] = toPoints(getPaths(container)[0])

    expect(first?.x).toBeLessThan(second?.x ?? 0)
    expect(third?.x).toBeLessThan(fourth?.x ?? 0)
    expect(first?.y).toBeLessThan(second?.y ?? 0)
    expect(second?.y).toBe(third?.y)
    expect(third?.y).toBeLessThan(fourth?.y ?? 0)
  })

  test('puts a day with the value 0 on the bottom edge', () => {
    const { container } = render(<LineChart {...PROPS} />)

    const [first, , , fourth] = toPoints(getPaths(container)[1])

    expect(fourth?.y).toBeGreaterThan(first?.y ?? 0)
  })

  test('breaks the line at a day without a value', () => {
    const { container } = render(
      <LineChart
        {...PROPS}
        series={[
          { name: 'Remaining', values: [10, 7, null, null], tone: 'primary' },
        ]}
      />,
    )

    const path = getPaths(container)[0]

    expect(toPoints(path)).toHaveLength(2)

    const { container: gap } = render(
      <LineChart
        {...PROPS}
        series={[{ name: 'Remaining', values: [10, null, 7, 2], tone: 'primary' }]}
      />,
    )

    expect(getPaths(gap)[0]?.getAttribute('d')?.match(/M/g)).toHaveLength(2)
  })

  test('marks a dashed series', () => {
    const { container } = render(<LineChart {...PROPS} />)

    const [remaining, ideal] = getPaths(container)

    expect(remaining).toHaveAttribute('data-dashed', 'false')
    expect(ideal).toHaveAttribute('data-dashed', 'true')
  })

  test('draws a marker at its day with its label', () => {
    const { container } = render(
      <LineChart {...PROPS} marker={{ index: 2, label: 'Today' }} />,
    )

    expect(container.querySelector('line[data-marker]')).toBeInTheDocument()
    expect(screen.getByText('Today', { selector: 'text' })).toBeInTheDocument()
  })

  test('draws no marker without one', () => {
    const { container } = render(<LineChart {...PROPS} />)

    expect(container.querySelector('line[data-marker]')).not.toBeInTheDocument()
  })

  test('draws one day as a point in the middle', () => {
    const { container } = render(
      <LineChart
        {...PROPS}
        labels={['1 Dec']}
        series={[{ name: 'Remaining', values: [5], tone: 'primary' }]}
      />,
    )

    expect(container.querySelectorAll('circle[data-point]')).toHaveLength(1)
    expect(container.innerHTML).not.toContain('NaN')
  })

  test('draws nothing but the axes and an empty table without days', () => {
    const { container } = render(
      <LineChart
        {...PROPS}
        labels={[]}
        series={[{ name: 'Series', values: [], tone: 'primary' }]}
      />,
    )

    expect(getPaths(container)).toHaveLength(0)
    expect(container.innerHTML).not.toContain('NaN')
    expect(screen.getAllByRole('row')).toHaveLength(1)
  })

  test('draws a flat line for a sprint without points', () => {
    const { container } = render(
      <LineChart
        {...PROPS}
        series={[{ name: 'Remaining', values: [0, 0, 0, 0], tone: 'primary' }]}
      />,
    )

    const ys = toPoints(getPaths(container)[0]).map(({ y }) => y)

    expect(new Set(ys).size).toBe(1)
    expect(container.innerHTML).not.toContain('NaN')
  })

  test('has a table for a screen reader that matches the data', () => {
    render(
      <LineChart
        {...PROPS}
        series={[
          { name: 'Remaining', values: [10, 7, null, null], tone: 'primary' },
        ]}
      />,
    )

    const table = screen.getByRole('table', { name: 'Burndown' })
    const rows = within(table).getAllByRole('row')

    expect(
      within(table)
        .getAllByRole('columnheader')
        .map(({ textContent }) => textContent),
    ).toEqual(['Day', 'Remaining'])
    expect(rows).toHaveLength(5)
    expect(rows[1]).toHaveTextContent('1 Dec10')
    expect(rows[2]).toHaveTextContent('2 Dec7')
    expect(rows[3]).toHaveTextContent('3 Dec—')
  })

  test('names the series in the legend and titles both axes', () => {
    render(<LineChart {...PROPS} />)

    const legend = screen.getByRole('list', { name: 'Burndown' })

    expect(within(legend).getByText('Remaining')).toBeInTheDocument()
    expect(within(legend).getByText('Ideal')).toBeInTheDocument()
    expect(screen.getByText('Day', { selector: 'text' })).toBeInTheDocument()
    expect(screen.getByText('Points', { selector: 'text' })).toBeInTheDocument()
  })

  test('shows the values of a day in a tooltip on hover and names it for a screen reader', () => {
    render(<LineChart {...PROPS} />)

    const column = screen.getByRole('img', {
      name: '2 Dec: Remaining 7, Ideal 6.67',
    })

    fireEvent.mouseEnter(getParent(column))

    const tooltip = getOpenTooltip()

    expect(tooltip).toHaveTextContent('2 Dec')
    expect(tooltip).toHaveTextContent('Remaining: 7')
    expect(tooltip).toHaveAttribute('data-popover-open')
  })

  test('is one tab stop and moves between the days with the arrows', () => {
    render(<LineChart {...PROPS} />)

    const columns = screen.getAllByRole('img')

    expect(columns.filter((column) => column.tabIndex === 0)).toHaveLength(1)

    columns[0]?.focus()
    fireEvent.keyDown(pick(columns, 0), { key: 'ArrowRight' })

    expect(columns[1]).toHaveFocus()
  })

  test('draws a column per label even when two labels are equal', () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined)

    const { container } = render(
      <LineChart
        {...PROPS}
        labels={['Sprint', 'Sprint', 'Sprint']}
        series={[{ name: 'Remaining', values: [1, 2, 3], tone: 'primary' }]}
      />,
    )

    expect(screen.getAllByRole('img')).toHaveLength(3)
    expect(screen.getAllByRole('row')).toHaveLength(4)
    expect(container.querySelectorAll('circle[data-point]')).toHaveLength(3)
    expect(error).not.toHaveBeenCalled()

    error.mockRestore()
  })
})
