import { describe, expect, test } from 'vitest'
import { AUDIT_EVENT_TYPE } from '@atrium/shared'
import {
  AUDIT_EVENT_CATEGORY,
  AUDIT_EVENT_ICONS,
  DEFAULT_AUDIT_EVENT_ICON,
} from '../../constants'
import { getAuditEventIcon } from './get-audit-event-icon'

const KNOWN_TYPES = Object.values(AUDIT_EVENT_TYPE)

const CATEGORIES = Object.values(AUDIT_EVENT_CATEGORY)

describe('getAuditEventIcon', () => {
  test.each(KNOWN_TYPES)('%s has its own icon and a category', (type) => {
    const entry = getAuditEventIcon(type)

    expect(entry).toBe(AUDIT_EVENT_ICONS[type])
    expect(entry.icon).toBeDefined()
    expect(CATEGORIES).toContain(entry.category)
  })

  test('puts a ban in the danger category', () => {
    const { category } = getAuditEventIcon(AUDIT_EVENT_TYPE.ACCOUNT_BANNED)

    expect(category).toBe(AUDIT_EVENT_CATEGORY.DANGER)
  })

  test('puts a role change in the people category', () => {
    const { category } = getAuditEventIcon(AUDIT_EVENT_TYPE.MEMBER_ROLE_CHANGED)

    expect(category).toBe(AUDIT_EVENT_CATEGORY.PEOPLE)
  })

  test('puts a password change in the settings category', () => {
    const { category } = getAuditEventIcon(AUDIT_EVENT_TYPE.PASSWORD_CHANGED)

    expect(category).toBe(AUDIT_EVENT_CATEGORY.SETTINGS)
  })

  test('gives an unknown type the default icon', () => {
    expect(getAuditEventIcon('something_new')).toBe(DEFAULT_AUDIT_EVENT_ICON)
  })
})
