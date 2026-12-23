import { useTranslation } from 'react-i18next'
import type { AuditEvent } from '@atrium/shared'
import { getPersonName } from '@shared/utils/get-person-name'
import { findIconEventKey, findWorkspaceRole } from '../../utils'

export function useAuditEventText() {
  const { t } = useTranslation()

  const getAccountName = (account: AuditEvent['actor']) => {
    return getPersonName(account?.name, t)
  }

  const getRoleName = (value: string) => {
    const role = findWorkspaceRole(value)

    if (!role) return value

    return t(`roles.${role}`)
  }

  const getEventText = ({ type, target, reason, details }: AuditEvent) => {
    const getDetail = (key: string) => details?.[key] ?? t('audit.missing')

    const iconKey = findIconEventKey({ type, details })

    if (iconKey) return t(iconKey, { name: getDetail('to') })

    return t(`audit.events.${type}`, {
      target: getAccountName(target),
      name: getDetail('name'),
      slug: getDetail('slug'),
      from: getDetail('from'),
      to: getDetail('to'),
      role: getRoleName(getDetail('role')),
      fromRole: getRoleName(getDetail('from')),
      toRole: getRoleName(getDetail('to')),
      reason: reason ?? t('audit.missing'),
    })
  }

  return { getAccountName, getEventText }
}
