import { describe, expect, test } from 'vitest'
import { createProjectFormSchema } from './projects.schemas'

describe('createProjectFormSchema', () => {
  test('accepts a project with an empty description and trims the texts', () => {
    expect(
      createProjectFormSchema.parse({ name: ' Сайт ', key: 'SAI', description: '' }),
    ).toEqual({ name: 'Сайт', key: 'SAI', description: '' })
  })

  test('has no copyStatusesFrom, the form never sends it', () => {
    expect(
      createProjectFormSchema.parse({
        name: 'Сайт',
        key: 'SAI',
        description: '',
        copyStatusesFrom: 'WEB',
      }),
    ).toEqual({ name: 'Сайт', key: 'SAI', description: '' })
  })

  test.each(['s', 'sai', 'SAITES', 'S1'])('rejects the key %s', (key) => {
    expect(
      createProjectFormSchema.safeParse({ name: 'Сайт', key, description: '' })
        .success,
    ).toBe(false)
  })

  test('rejects an empty name', () => {
    expect(
      createProjectFormSchema.safeParse({ name: ' ', key: 'SAI', description: '' })
        .success,
    ).toBe(false)
  })
})
