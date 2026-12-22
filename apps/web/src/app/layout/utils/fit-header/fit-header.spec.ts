import { describe, expect, test } from 'vitest'
import { buildHeader } from '@app/testing/build-header'
import { fitHeader } from './fit-header'

describe('fitHeader', () => {
  test('leaves a header whose content fits alone', () => {
    const header = buildHeader(700, [700])

    fitHeader(header)

    expect(header).not.toHaveAttribute('data-fit')
  })

  test('adds one step at a time until the content fits', () => {
    const header = buildHeader(700, [900, 760, 690, 600])

    fitHeader(header)

    expect(header).toHaveAttribute('data-fit', 'labels brand')
  })

  test('takes every step when nothing is enough', () => {
    const header = buildHeader(700, [900])

    fitHeader(header)

    expect(header).toHaveAttribute('data-fit', 'labels brand names compact wrap')
  })

  test('gives the room back once the content fits again', () => {
    const header = buildHeader(700, [700])

    header.setAttribute('data-fit', 'labels brand')

    fitHeader(header)

    expect(header).not.toHaveAttribute('data-fit')
  })
})
