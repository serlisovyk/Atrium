import { describe, expect, test } from 'vitest'
import { AUDIT_EVENT_TYPE } from '@atrium/shared'
import {
  ACCOUNT_AUDIT_GROUPS,
  AUDIT_GROUP_TYPES,
  WORKSPACE_AUDIT_GROUPS,
} from './audit-groups.constants'

describe('audit groups', () => {
  test('hold every event type exactly once', () => {
    const types = Object.values(AUDIT_GROUP_TYPES).flat().toSorted()

    expect(types).toEqual(Object.values(AUDIT_EVENT_TYPE).toSorted())
  })

  test('are offered by one screen each', () => {
    const offered = [...WORKSPACE_AUDIT_GROUPS, ...ACCOUNT_AUDIT_GROUPS].toSorted()

    expect(offered).toEqual(Object.keys(AUDIT_GROUP_TYPES).toSorted())
  })
})
