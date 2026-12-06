import { useWorkspace } from '@features/workspaces'
import { Form } from '@shared/forms'
import { INVITE_DEFAULT_VALUES } from '../../constants'
import { useCreateInviteMutation, useInviteRoles } from '../../hooks'
import { InviteLink } from '../invite-link'
import { inviteFormSchema } from '../../schemas'
import type { InviteDialogContentProps } from '../../types'
import { buildInviteFields, buildInviteLink, toInviteRequest } from '../../utils'

export function InviteDialogContent({ onClose }: InviteDialogContentProps) {
  const { slug } = useWorkspace()

  const roles = useInviteRoles()

  const { data, mutateAsync } = useCreateInviteMutation(slug)

  if (data) {
    return <InviteLink link={buildInviteLink(data.token)} onDone={onClose} />
  }

  return (
    <Form
      schema={inviteFormSchema}
      defaultValues={INVITE_DEFAULT_VALUES}
      fields={buildInviteFields(roles)}
      submitLabel="invites.create.submit"
      onSubmit={(values) => mutateAsync(toInviteRequest(values))}
    />
  )
}
