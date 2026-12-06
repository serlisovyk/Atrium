import { useWorkspace } from '@features/workspaces'
import { Form } from '@shared/forms'
import { INVITE_DEFAULT_VALUES } from '../../constants'
import { useInviteRoles } from '../../hooks'
import { useCreateInviteMutation } from '../../queries'
import { InviteLink } from '../invite-link'
import { inviteFormSchema } from '../../schemas'
import type { InviteDialogContentProps } from '../../types'
import { buildInviteFields, buildInviteLink, toInviteRequest } from '../../utils'

export function InviteDialogContent({ onClose }: InviteDialogContentProps) {
  const { slug } = useWorkspace()

  const roles = useInviteRoles()

  const { createInvite, createdInvite } = useCreateInviteMutation(slug)

  if (createdInvite) {
    return (
      <InviteLink link={buildInviteLink(createdInvite.token)} onDone={onClose} />
    )
  }

  return (
    <Form
      schema={inviteFormSchema}
      defaultValues={INVITE_DEFAULT_VALUES}
      fields={buildInviteFields(roles)}
      submitLabel="invites.create.submit"
      onSubmit={(values) => createInvite(toInviteRequest(values))}
    />
  )
}
