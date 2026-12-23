import { act, renderHook } from '@testing-library/react'
import { describe, expect, test } from 'vitest'
import type { AuditEvent } from '@atrium/shared'
import { i18n } from '@shared/i18n'
import { buildAuditEvent, GRACE } from '../../testing'
import { useAuditEventText } from './use-audit-event-text'

interface EventCase {
  label: string
  event: AuditEvent
  uk: string
  en: string
}

const EVENT_CASES: readonly EventCase[] = [
  {
    label: 'workspace_created',
    event: buildAuditEvent(1),
    uk: 'Створено простір «Ada Lab» (ada-lab)',
    en: 'Created the workspace “Ada Lab” (ada-lab)',
  },
  {
    label: 'workspace_renamed',
    event: buildAuditEvent(1, {
      type: 'workspace_renamed',
      details: { from: 'Lab', to: 'Ada Lab' },
    }),
    uk: 'Змінено назву простору: «Lab» → «Ada Lab»',
    en: 'Renamed the workspace: “Lab” → “Ada Lab”',
  },
  {
    label: 'workspace_slug_changed',
    event: buildAuditEvent(1, {
      type: 'workspace_slug_changed',
      details: { from: 'lab', to: 'ada-lab' },
    }),
    uk: 'Змінено адресу простору: lab → ada-lab',
    en: 'Changed the workspace address: lab → ada-lab',
  },
  {
    label: 'workspace_deleted',
    event: buildAuditEvent(1, { type: 'workspace_deleted' }),
    uk: 'Видалено простір «Ada Lab» (ada-lab)',
    en: 'Deleted the workspace “Ada Lab” (ada-lab)',
  },
  {
    label: 'ownership_transferred',
    event: buildAuditEvent(1, {
      type: 'ownership_transferred',
      target: GRACE,
      details: null,
    }),
    uk: 'Передано власність: Grace',
    en: 'Transferred ownership to Grace',
  },
  {
    label: 'invite_created',
    event: buildAuditEvent(1, {
      type: 'invite_created',
      details: { inviteId: 'i-1', role: 'member' },
    }),
    uk: 'Створено запрошення (роль: Учасник)',
    en: 'Created an invite (role: Member)',
  },
  {
    label: 'invite_revoked',
    event: buildAuditEvent(1, {
      type: 'invite_revoked',
      details: { inviteId: 'i-1', role: 'guest' },
    }),
    uk: 'Відкликано запрошення (роль: Гість)',
    en: 'Revoked an invite (role: Guest)',
  },
  {
    label: 'invite_used',
    event: buildAuditEvent(1, {
      type: 'invite_used',
      details: { inviteId: 'i-1', role: 'admin' },
    }),
    uk: 'Використано запрошення (роль: Адміністратор)',
    en: 'Joined with an invite (role: Admin)',
  },
  {
    label: 'member_role_changed',
    event: buildAuditEvent(1, {
      type: 'member_role_changed',
      target: GRACE,
      details: { from: 'member', to: 'admin' },
    }),
    uk: 'Змінено роль учасника Grace: Учасник → Адміністратор',
    en: 'Changed the role of Grace: Member → Admin',
  },
  {
    label: 'member_removed',
    event: buildAuditEvent(1, {
      type: 'member_removed',
      target: GRACE,
      details: null,
    }),
    uk: 'Видалено учасника Grace',
    en: 'Removed the member Grace',
  },
  {
    label: 'member_left',
    event: buildAuditEvent(1, { type: 'member_left', details: null }),
    uk: 'Простір залишено',
    en: 'Left the workspace',
  },
  {
    label: 'project_created',
    event: buildAuditEvent(1, {
      type: 'project_created',
      details: { projectId: 'p-1', name: 'Сайт', key: 'SAI' },
    }),
    uk: 'Створено проєкт Сайт',
    en: 'Created the project Сайт',
  },
  {
    label: 'project_renamed',
    event: buildAuditEvent(1, {
      type: 'project_renamed',
      details: { projectId: 'p-1', key: 'SAI', from: 'Сайт', to: 'Лендінг' },
    }),
    uk: 'Перейменовано проєкт: «Сайт» → «Лендінг»',
    en: 'Renamed the project: “Сайт” → “Лендінг”',
  },
  {
    label: 'project_archived',
    event: buildAuditEvent(1, {
      type: 'project_archived',
      details: { projectId: 'p-1', name: 'Сайт', key: 'SAI' },
    }),
    uk: 'Проєкт Сайт архівовано',
    en: 'Archived the project Сайт',
  },
  {
    label: 'project_restored',
    event: buildAuditEvent(1, {
      type: 'project_restored',
      details: { projectId: 'p-1', name: 'Сайт', key: 'SAI' },
    }),
    uk: 'Проєкт Сайт відновлено',
    en: 'Restored the project Сайт',
  },
  {
    label: 'project_deleted',
    event: buildAuditEvent(1, {
      type: 'project_deleted',
      details: { projectId: 'p-1', name: 'Сайт', key: 'SAI' },
    }),
    uk: 'Видалено проєкт Сайт',
    en: 'Deleted the project Сайт',
  },
  {
    label: 'project_guest_added',
    event: buildAuditEvent(1, {
      type: 'project_guest_added',
      target: GRACE,
      details: { projectId: 'p-1', name: 'Сайт', key: 'SAI' },
    }),
    uk: 'Гостя Grace додано до проєкту Сайт',
    en: 'Added the guest Grace to the project Сайт',
  },
  {
    label: 'project_guest_removed',
    event: buildAuditEvent(1, {
      type: 'project_guest_removed',
      target: GRACE,
      details: { projectId: 'p-1', name: 'Сайт', key: 'SAI' },
    }),
    uk: 'Гостя Grace прибрано з проєкту Сайт',
    en: 'Removed the guest Grace from the project Сайт',
  },
  {
    label: 'password_changed',
    event: buildAuditEvent(1, { type: 'password_changed', details: null }),
    uk: 'Змінено пароль',
    en: 'Changed the password',
  },
  {
    label: 'logged_out_everywhere',
    event: buildAuditEvent(1, { type: 'logged_out_everywhere', details: null }),
    uk: 'Вихід на всіх пристроях',
    en: 'Logged out on all devices',
  },
  {
    label: 'reset_link_created',
    event: buildAuditEvent(1, {
      type: 'reset_link_created',
      target: GRACE,
      details: null,
    }),
    uk: 'Створено посилання для скидання пароля: Grace',
    en: 'Created a password reset link for Grace',
  },
  {
    label: 'password_reset',
    event: buildAuditEvent(1, { type: 'password_reset', details: null }),
    uk: 'Пароль скинуто за посиланням',
    en: 'Reset the password with a link',
  },
  {
    label: 'account_banned',
    event: buildAuditEvent(1, {
      type: 'account_banned',
      target: GRACE,
      reason: 'Spam',
      details: null,
    }),
    uk: 'Заблоковано акаунт Grace. Причина: Spam',
    en: 'Banned the account Grace. Reason: Spam',
  },
  {
    label: 'account_unbanned',
    event: buildAuditEvent(1, {
      type: 'account_unbanned',
      target: GRACE,
      details: null,
    }),
    uk: 'Розблоковано акаунт Grace',
    en: 'Unbanned the account Grace',
  },
  {
    label: 'an icon set of workspace_renamed',
    event: buildAuditEvent(1, {
      type: 'workspace_renamed',
      details: { from: 'Сайт', to: 'Сайт', icon: 'set' },
    }),
    uk: 'Змінено іконку простору',
    en: 'Changed the workspace icon',
  },
  {
    label: 'an icon removed of workspace_renamed',
    event: buildAuditEvent(1, {
      type: 'workspace_renamed',
      details: { from: 'Сайт', to: 'Сайт', icon: 'removed' },
    }),
    uk: 'Прибрано іконку простору',
    en: 'Removed the workspace icon',
  },
  {
    label: 'an icon set of project_renamed',
    event: buildAuditEvent(1, {
      type: 'project_renamed',
      details: { from: 'Сайт', to: 'Сайт', icon: 'set' },
    }),
    uk: 'Змінено іконку проєкту Сайт',
    en: 'Changed the icon of the project Сайт',
  },
  {
    label: 'an icon removed of project_renamed',
    event: buildAuditEvent(1, {
      type: 'project_renamed',
      details: { from: 'Сайт', to: 'Сайт', icon: 'removed' },
    }),
    uk: 'Прибрано іконку проєкту Сайт',
    en: 'Removed the icon of the project Сайт',
  },
]

describe('useAuditEventText', () => {
  test.each(EVENT_CASES)('writes $label in Ukrainian', ({ event, uk }) => {
    const { result } = renderHook(() => useAuditEventText())

    expect(result.current.getEventText(event)).toBe(uk)
  })

  test.each(EVENT_CASES)('writes $label in English', async ({ event, en }) => {
    await act(() => i18n.changeLanguage('en'))

    const { result } = renderHook(() => useAuditEventText())

    expect(result.current.getEventText(event)).toBe(en)
  })

  test('names a target that no longer exists', () => {
    const event = buildAuditEvent(1, {
      type: 'member_removed',
      target: null,
      details: null,
    })

    const { result } = renderHook(() => useAuditEventText())

    expect(result.current.getEventText(event)).toBe(
      'Видалено учасника Видалений користувач',
    )
  })

  test('writes a dash for a detail the event lacks', () => {
    const event = buildAuditEvent(1, {
      type: 'workspace_renamed',
      details: { from: 'Lab' },
    })

    const { result } = renderHook(() => useAuditEventText())

    expect(result.current.getEventText(event)).toBe(
      'Змінено назву простору: «Lab» → «—»',
    )
  })

  test('shows a role it does not know as it came and ignores unknown keys', () => {
    const event = buildAuditEvent(1, {
      type: 'invite_created',
      details: { inviteId: 'i-1', role: 'moderator', color: 'red' },
    })

    const { result } = renderHook(() => useAuditEventText())

    expect(result.current.getEventText(event)).toBe(
      'Створено запрошення (роль: moderator)',
    )
  })

  test('gives the name of an account, or the text for one that is gone', () => {
    const { result } = renderHook(() => useAuditEventText())

    expect(result.current.getAccountName(GRACE)).toBe('Grace')
    expect(result.current.getAccountName(null)).toBe('Видалений користувач')
  })
})
