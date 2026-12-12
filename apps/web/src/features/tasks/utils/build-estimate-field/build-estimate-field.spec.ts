import { describe, expect, test } from 'vitest'
import { buildEstimateField } from './build-estimate-field'

describe('buildEstimateField', () => {
  const UNITS = { hours: 'г', minutes: 'хв' }

  test('is a combobox of the estimate with no hint', () => {
    const field = buildEstimateField(UNITS)

    expect(field).toMatchObject({
      name: 'estimate',
      type: 'combobox',
      label: 'tasks.fields.estimate',
    })
    expect(field.hint).toBeUndefined()
  })

  test('offers the ready values in the units of the language, as minutes', () => {
    const { options } = buildEstimateField(UNITS)

    expect(options).toEqual([
      { value: '15', text: '15хв' },
      { value: '30', text: '30хв' },
      { value: '60', text: '1г' },
      { value: '120', text: '2г' },
      { value: '180', text: '3г' },
      { value: '240', text: '4г' },
      { value: '360', text: '6г' },
      { value: '480', text: '8г' },
    ])
  })

  test('uses other units for another language', () => {
    const { options } = buildEstimateField({ hours: 'h', minutes: 'm' })

    expect(options?.[0]).toEqual({ value: '15', text: '15m' })
    expect(options?.[2]).toEqual({ value: '60', text: '1h' })
  })
})
