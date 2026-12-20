import { describe, expect, test } from 'vitest'
import { toDistinctIds, toLabelIds } from '@shared/utils'

describe('toDistinctIds', () => {
  test('drops the missing ids and the repeats, keeping the order', () => {
    expect(toDistinctIds(['bob', null, 'carol', 'bob', undefined])).toEqual([
      'bob',
      'carol',
    ])
  })

  test('is empty for nobody', () => {
    expect(toDistinctIds([null])).toEqual([])
  })
})

describe('toLabelIds', () => {
  test('takes the label ids of the rows, sorted', () => {
    expect(toLabelIds([{ labelId: 'b' }, { labelId: 'a' }])).toEqual(['a', 'b'])
  })
})
