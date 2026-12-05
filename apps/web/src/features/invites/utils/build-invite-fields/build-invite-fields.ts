import type { MemberRole } from '@atrium/shared'
import type { FormFieldConfig, FormFieldOption } from '@shared/forms'
import { EXPIRY_OPTIONS, MAX_USES_OPTIONS } from '../../constants'
import type { InviteFormValues } from '../../types'

export function buildInviteFields(
  roles: readonly MemberRole[],
): readonly FormFieldConfig<InviteFormValues>[] {
  const roleOptions = roles.map<FormFieldOption>((role) => ({
    value: role,
    label: `roles.${role}`,
  }))

  return [
    {
      name: 'role',
      type: 'select',
      label: 'invites.fields.role',
      options: roleOptions,
    },
    {
      name: 'expiresInDays',
      type: 'select',
      label: 'invites.fields.expiresInDays',
      options: EXPIRY_OPTIONS,
    },
    {
      name: 'maxUses',
      type: 'select',
      label: 'invites.fields.maxUses',
      options: MAX_USES_OPTIONS,
    },
  ]
}
