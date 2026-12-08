import { describe, expect, test } from 'vitest'
import { createProjectFormSchema } from './projects.schemas'

describe('createProjectFormSchema', () => {
  test('accepts a project with an empty description and trims the texts', () => {
    expect(
      createProjectFormSchema.parse({
        name: ' Сайт ',
        key: 'SAI',
        description: '',
        copyStatusesFrom: '',
      }),
    ).toEqual({ name: 'Сайт', key: 'SAI', description: '', copyStatusesFrom: '' })
  })

  test('keeps copyStatusesFrom, an empty value stands for the default set', () => {
    expect(
      createProjectFormSchema.parse({
        name: 'Сайт',
        key: 'SAI',
        description: '',
        copyStatusesFrom: 'WEB',
      }),
    ).toEqual({
      name: 'Сайт',
      key: 'SAI',
      description: '',
      copyStatusesFrom: 'WEB',
    })
    expect(
      createProjectFormSchema.safeParse({
        name: 'Сайт',
        key: 'SAI',
        description: '',
        copyStatusesFrom: '',
      }).success,
    ).toBe(true)
  })

  test.each(['s', 'sai', 'SAITES', 'S1'])('rejects the key %s', (key) => {
    expect(
      createProjectFormSchema.safeParse({
        name: 'Сайт',
        key,
        description: '',
        copyStatusesFrom: '',
      }).success,
    ).toBe(false)
  })

  test('rejects an empty name', () => {
    expect(
      createProjectFormSchema.safeParse({
        name: ' ',
        key: 'SAI',
        description: '',
        copyStatusesFrom: '',
      }).success,
    ).toBe(false)
  })
})
