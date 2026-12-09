import { render, screen } from '@testing-library/react'
import { describe, expect, test } from 'vitest'
import { Skeleton } from '../skeleton'
import { SkeletonList } from './skeleton-list'

describe('SkeletonList', () => {
  test('is a busy status named by the label', () => {
    render(
      <SkeletonList label="Loading" count={2}>
        <Skeleton />
      </SkeletonList>,
    )

    expect(screen.getByRole('status', { name: 'Loading' })).toHaveAttribute(
      'aria-busy',
      'true',
    )
  })

  test('repeats its row as many times as it is told', () => {
    render(
      <SkeletonList label="Loading" count={5}>
        <Skeleton shape="circle" />
      </SkeletonList>,
    )

    const rows = screen.getByRole('status').children

    expect(rows).toHaveLength(5)
    expect(rows[4]).toHaveAttribute('data-shape', 'circle')
  })

  test('lays its rows out in a column unless told to use a row', () => {
    const { rerender } = render(
      <SkeletonList label="Loading" count={2}>
        <Skeleton />
      </SkeletonList>,
    )

    expect(screen.getByRole('status')).toHaveAttribute('data-direction', 'column')

    rerender(
      <SkeletonList label="Loading" count={2} direction="row">
        <Skeleton />
      </SkeletonList>,
    )

    expect(screen.getByRole('status')).toHaveAttribute('data-direction', 'row')
  })
})
