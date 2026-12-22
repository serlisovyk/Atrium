import { describe, expect, test } from 'vitest'
import { toFormErrorKind } from './to-form-error-kind'

describe('toFormErrorKind', () => {
  test('gives bad credentials their own neutral kind', () => {
    expect(toFormErrorKind('INVALID_CREDENTIALS')).toBe('INVALID_CREDENTIALS')
  })

  test('gives the rate limit its own kind', () => {
    expect(toFormErrorKind('TOO_MANY_REQUESTS')).toBe('TOO_MANY_REQUESTS')
  })

  test('gives a write into an archived project its own kind', () => {
    expect(toFormErrorKind('PROJECT_ARCHIVED')).toBe('PROJECT_ARCHIVED')
  })

  test('gives a person who is not a guest their own kind', () => {
    expect(toFormErrorKind('NOT_A_GUEST')).toBe('NOT_A_GUEST')
  })

  test('gives a change that breaks the required statuses its own kind', () => {
    expect(toFormErrorKind('STATUS_REQUIRED')).toBe('STATUS_REQUIRED')
  })

  test('gives a task over the link limit its own kind', () => {
    expect(toFormErrorKind('TASK_LINKS_LIMIT')).toBe('TASK_LINKS_LIMIT')
  })

  test('gives a task changed by someone else its own kind', () => {
    expect(toFormErrorKind('TASK_EDIT_CONFLICT')).toBe('TASK_EDIT_CONFLICT')
  })

  test('gives a project over the label limit its own kind', () => {
    expect(toFormErrorKind('LABELS_LIMIT')).toBe('LABELS_LIMIT')
  })

  test('gives a project over the status limit its own kind', () => {
    expect(toFormErrorKind('STATUSES_LIMIT')).toBe('STATUSES_LIMIT')
  })

  test('gives a project over the sprint limit its own kind', () => {
    expect(toFormErrorKind('SPRINTS_LIMIT')).toBe('SPRINTS_LIMIT')
  })

  test('gives a project over the template limit its own kind', () => {
    expect(toFormErrorKind('TASK_TEMPLATES_LIMIT')).toBe('TASK_TEMPLATES_LIMIT')
  })

  test('gives a project over the guest limit its own kind', () => {
    expect(toFormErrorKind('PROJECT_GUESTS_LIMIT')).toBe('PROJECT_GUESTS_LIMIT')
  })

  test('gives a workspace over the project limit its own kind', () => {
    expect(toFormErrorKind('PROJECTS_LIMIT')).toBe('PROJECTS_LIMIT')
  })

  test('gives a workspace over the member limit its own kind', () => {
    expect(toFormErrorKind('WORKSPACE_MEMBERS_LIMIT')).toBe(
      'WORKSPACE_MEMBERS_LIMIT',
    )
  })

  test.each([
    'FILE_NOT_UPLOADED',
    'FILE_SIZE_MISMATCH',
    'FILE_TYPE_MISMATCH',
    'FILE_IMAGE_INVALID',
    'FILE_CONFIRMATION_RUNNING',
    'FILE_PURPOSE_MISMATCH',
    'FILE_NOT_CONFIRMED',
  ])('gives the upload error %s its own kind', (code) => {
    expect(toFormErrorKind(code)).toBe(code)
  })

  test('calls every other code and a missing code a general error', () => {
    expect(toFormErrorKind('INTERNAL')).toBe('GENERAL')
    expect(toFormErrorKind('SERVICE_UNAVAILABLE')).toBe('GENERAL')
    expect(toFormErrorKind('MADE_UP')).toBe('GENERAL')
    expect(toFormErrorKind(undefined)).toBe('GENERAL')
  })
})
