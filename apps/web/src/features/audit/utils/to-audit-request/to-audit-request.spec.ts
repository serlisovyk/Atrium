import { describe, expect, test } from 'vitest'
import { ACCOUNT_AUDIT_GROUPS, WORKSPACE_AUDIT_GROUPS } from '../../constants'
import { toAuditRequest } from './to-audit-request'

const ACTOR_ID = '2a1d0c47-6b0e-4a1f-9d0b-0c8f6a1e0b02'

describe('toAuditRequest', () => {
  test('asks for the first page and nothing else with an empty address', () => {
    expect(toAuditRequest({}, WORKSPACE_AUDIT_GROUPS)).toEqual({ page: 1 })
  })

  test('carries the page, the text, the author and the days', () => {
    const search = {
      searchTerm: 'Марта',
      from: '2026-12-01',
      to: '2026-12-13',
      page: 3,
    }

    expect(toAuditRequest(search, WORKSPACE_AUDIT_GROUPS, ACTOR_ID)).toEqual({
      ...search,
      actorId: ACTOR_ID,
    })
  })

  test('turns the groups into the types of the events as a comma list', () => {
    expect(toAuditRequest({ group: 'projects' }, WORKSPACE_AUDIT_GROUPS).type).toBe(
      'project_created,project_renamed,project_archived,project_restored,project_deleted',
    )
  })

  test('joins the types of several groups in the order of the address', () => {
    expect(
      toAuditRequest({ group: 'bans,passwords' }, ACCOUNT_AUDIT_GROUPS).type,
    ).toBe(
      'account_banned,account_unbanned,password_changed,logged_out_everywhere,reset_link_created,password_reset,access_token_created,access_token_revoked,account_deleted',
    )
  })

  test('ignores a group the screen does not offer', () => {
    expect(
      toAuditRequest({ group: 'bans' }, WORKSPACE_AUDIT_GROUPS).type,
    ).toBeUndefined()
    expect(
      toAuditRequest({ group: 'bans,access' }, WORKSPACE_AUDIT_GROUPS).type,
    ).toBe(
      'invite_created,invite_revoked,invite_used,project_guest_added,project_guest_removed',
    )
  })
})
