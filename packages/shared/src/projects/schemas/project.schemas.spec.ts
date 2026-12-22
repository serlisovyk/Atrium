import { describe, expect, test } from 'vitest'
import {
  PROJECT_DESCRIPTION_MAX_LENGTH,
  PROJECT_NAME_MAX_LENGTH,
} from '../constants'
import {
  createProjectRequestSchema,
  deleteProjectRequestSchema,
  projectKeySchema,
  projectListItemSchema,
  projectParamsSchema,
  projectResponseSchema,
  projectSchema,
  projectsResponseSchema,
  projectWithSavedSchema,
  updateProjectRequestSchema,
} from './project.schemas'

const PROJECT = {
  id: 'a1d6bd39-0b1f-4f5c-8a23-3a4a0d9d5d12',
  name: 'Website',
  key: 'WEB',
  description: '',
  archivedAt: null,
  sprintsEnabled: false,
  iconUrl: null,
  createdAt: '2026-12-07T10:00:00.000Z',
  updatedAt: '2026-12-07T10:00:00.000Z',
}

describe('projectKeySchema', () => {
  test.each(['AB', 'WEB', 'ABCDE'])('accepts the key %s', (key) => {
    expect(projectKeySchema.parse(key)).toBe(key)
  })

  test.each([
    ['one letter', 'A'],
    ['six letters', 'ABCDEF'],
    ['lowercase letters', 'web'],
    ['a mix of cases', 'Web'],
    ['a digit', 'WE1'],
    ['a hyphen', 'W-B'],
    ['a Cyrillic letter', 'ВЕБ'],
    ['a space', 'W B'],
    ['an empty string', ''],
  ])('rejects %s', (_label, key) => {
    expect(projectKeySchema.safeParse(key).success).toBe(false)
  })
})

describe('projectSchema', () => {
  test('accepts an active project', () => {
    expect(projectSchema.parse(PROJECT)).toEqual(PROJECT)
  })

  test('accepts an archived project', () => {
    const archived = { ...PROJECT, archivedAt: '2026-12-08T10:00:00.000Z' }

    expect(projectSchema.parse(archived)).toEqual(archived)
  })

  test.each([
    ['an id that is not a uuid', { id: 'one' }],
    ['a date that is not ISO', { createdAt: 'today' }],
    ['a malformed key', { key: 'web' }],
    ['a missing description', { description: undefined }],
  ])('rejects %s', (_label, change) => {
    expect(projectSchema.safeParse({ ...PROJECT, ...change }).success).toBe(false)
  })
})

describe('projectWithSavedSchema and projectResponseSchema', () => {
  test('add the flag of the caller to a project', () => {
    const project = { ...PROJECT, isSaved: true }

    expect(projectWithSavedSchema.parse(project)).toEqual(project)
    expect(projectResponseSchema.parse({ project })).toEqual({ project })
  })

  test('reject a project without the flag or with a flag that is not a boolean', () => {
    expect(projectWithSavedSchema.safeParse(PROJECT).success).toBe(false)
    expect(
      projectWithSavedSchema.safeParse({ ...PROJECT, isSaved: 'yes' }).success,
    ).toBe(false)
  })

  test('leave projectSchema as it is, for the events shared by people', () => {
    expect(projectSchema.parse({ ...PROJECT, isSaved: true })).toEqual(PROJECT)
  })
})

describe('projectListItemSchema', () => {
  test('adds the number of tasks outside the trash and the flag to a project', () => {
    const item = { ...PROJECT, isSaved: false, taskCount: 3 }

    expect(projectListItemSchema.parse(item)).toEqual(item)
  })

  test.each([
    ['a missing count', undefined],
    ['a negative count', -1],
    ['a fraction', 1.5],
    ['a string', '2'],
  ])('rejects %s', (_label, taskCount) => {
    expect(
      projectListItemSchema.safeParse({ ...PROJECT, isSaved: false, taskCount })
        .success,
    ).toBe(false)
  })
})

describe('createProjectRequestSchema', () => {
  test('defaults the description to an empty string', () => {
    expect(
      createProjectRequestSchema.parse({ name: 'Website', key: 'WEB' }),
    ).toEqual({
      name: 'Website',
      key: 'WEB',
      description: '',
    })
  })

  test('trims the name and the description', () => {
    const parsed = createProjectRequestSchema.parse({
      name: '  Website  ',
      key: 'WEB',
      description: '  The site  ',
    })

    expect(parsed).toMatchObject({ name: 'Website', description: 'The site' })
  })

  test('accepts the longest name and description', () => {
    const result = createProjectRequestSchema.safeParse({
      name: 'n'.repeat(PROJECT_NAME_MAX_LENGTH),
      key: 'WEB',
      description: 'd'.repeat(PROJECT_DESCRIPTION_MAX_LENGTH),
    })

    expect(result.success).toBe(true)
  })

  test.each([
    ['a missing name', { name: undefined }],
    ['a blank name', { name: '   ' }],
    ['a name over the limit', { name: 'n'.repeat(PROJECT_NAME_MAX_LENGTH + 1) }],
    ['a missing key', { key: undefined }],
    ['a lowercase key', { key: 'web' }],
    [
      'a description over the limit',
      { description: 'd'.repeat(PROJECT_DESCRIPTION_MAX_LENGTH + 1) },
    ],
  ])('rejects %s', (_label, change) => {
    const body = { name: 'Website', key: 'WEB', ...change }

    expect(createProjectRequestSchema.safeParse(body).success).toBe(false)
  })

  test('accepts the key of a project to copy the statuses from', () => {
    const parsed = createProjectRequestSchema.parse({
      name: 'Website',
      key: 'WEB',
      copyStatusesFrom: 'OLD',
    })

    expect(parsed.copyStatusesFrom).toBe('OLD')
  })

  test('leaves copyStatusesFrom out when it is not sent', () => {
    const parsed = createProjectRequestSchema.parse({ name: 'Website', key: 'WEB' })

    expect('copyStatusesFrom' in parsed).toBe(false)
  })

  test('rejects a malformed key to copy the statuses from', () => {
    const body = { name: 'Website', key: 'WEB', copyStatusesFrom: 'old' }

    expect(createProjectRequestSchema.safeParse(body).success).toBe(false)
  })

  test('drops the fields a client may not send', () => {
    const parsed = createProjectRequestSchema.parse({
      name: 'Website',
      key: 'WEB',
      id: PROJECT.id,
      archivedAt: PROJECT.createdAt,
    })

    expect(Object.keys(parsed).toSorted()).toEqual(['description', 'key', 'name'])
  })
})

describe('updateProjectRequestSchema', () => {
  test('accepts a name alone, a description alone, or both', () => {
    expect(updateProjectRequestSchema.parse({ name: 'Site' })).toEqual({
      name: 'Site',
    })
    expect(updateProjectRequestSchema.parse({ description: '' })).toEqual({
      description: '',
    })
    expect(
      updateProjectRequestSchema.parse({ name: 'Site', description: 'The site' }),
    ).toEqual({ name: 'Site', description: 'The site' })
  })

  test('trims the name and the description', () => {
    expect(
      updateProjectRequestSchema.parse({
        name: '  Site  ',
        description: '  Text  ',
      }),
    ).toEqual({ name: 'Site', description: 'Text' })
  })

  test('accepts the sprints switch alone', () => {
    expect(updateProjectRequestSchema.parse({ sprintsEnabled: true })).toEqual({
      sprintsEnabled: true,
    })
  })

  test('rejects a sprints switch that is not a boolean', () => {
    expect(
      updateProjectRequestSchema.safeParse({ sprintsEnabled: 'yes' }).success,
    ).toBe(false)
  })

  test.each([
    ['an empty body', {}],
    ['only fields a client may not send', { key: 'WEB', archivedAt: null }],
    ['a blank name', { name: '   ' }],
    ['a name over the limit', { name: 'n'.repeat(PROJECT_NAME_MAX_LENGTH + 1) }],
    [
      'a description over the limit',
      { description: 'd'.repeat(PROJECT_DESCRIPTION_MAX_LENGTH + 1) },
    ],
  ])('rejects %s', (_label, body) => {
    expect(updateProjectRequestSchema.safeParse(body).success).toBe(false)
  })

  test('drops the key and the other fields a client may not send', () => {
    const parsed = updateProjectRequestSchema.parse({
      name: 'Site',
      key: 'NEW',
      id: PROJECT.id,
    })

    expect(parsed).toEqual({ name: 'Site' })
  })
})

describe('deleteProjectRequestSchema', () => {
  test('accepts a key', () => {
    expect(deleteProjectRequestSchema.parse({ key: 'WEB' })).toEqual({ key: 'WEB' })
  })

  test.each([
    ['a missing key', {}],
    ['a lowercase key', { key: 'web' }],
    ['a name instead of a key', { name: 'Website' }],
  ])('rejects %s', (_label, body) => {
    expect(deleteProjectRequestSchema.safeParse(body).success).toBe(false)
  })
})

describe('projectParamsSchema', () => {
  test('accepts a slug and a key', () => {
    expect(projectParamsSchema.parse({ slug: 'my-team', key: 'WEB' })).toEqual({
      slug: 'my-team',
      key: 'WEB',
    })
  })

  test.each([
    ['a lowercase key', { slug: 'my-team', key: 'web' }],
    ['a missing key', { slug: 'my-team' }],
    ['a malformed slug', { slug: 'My Team', key: 'WEB' }],
  ])('rejects %s', (_label, params) => {
    expect(projectParamsSchema.safeParse(params).success).toBe(false)
  })
})

describe('project responses', () => {
  test('wraps one project', () => {
    const project = { ...PROJECT, isSaved: false }

    expect(projectResponseSchema.parse({ project })).toEqual({ project })
  })

  test('wraps a list, possibly empty', () => {
    expect(
      projectsResponseSchema.parse({
        projects: [{ ...PROJECT, isSaved: false, taskCount: 0 }],
      }).projects,
    ).toHaveLength(1)
    expect(projectsResponseSchema.parse({ projects: [] }).projects).toEqual([])
  })

  test('rejects a project without its task count', () => {
    expect(projectsResponseSchema.safeParse({ projects: [PROJECT] }).success).toBe(
      false,
    )
  })
})
