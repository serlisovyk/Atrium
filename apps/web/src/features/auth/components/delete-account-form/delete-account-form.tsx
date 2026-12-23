import { useTranslation } from 'react-i18next'
import { deleteAccountRequestSchema } from '@atrium/shared'
import { Form } from '@shared/forms'
import {
  DELETE_ACCOUNT_DEFAULT_VALUES,
  DELETE_ACCOUNT_FIELDS,
} from '../../constants'
import { useDeleteAccount } from '../../hooks'
import { OwnedWorkspaceList } from '../owned-workspace-list'
import styles from './delete-account-form.module.css'

export function DeleteAccountForm() {
  const { t } = useTranslation()

  const { deleteAccount, ownedWorkspaces } = useDeleteAccount()

  return (
    <div className={styles.content}>
      <p>{t('auth.deleteAccount.warning')}</p>
      <Form
        schema={deleteAccountRequestSchema}
        defaultValues={DELETE_ACCOUNT_DEFAULT_VALUES}
        fields={DELETE_ACCOUNT_FIELDS}
        submitLabel="auth.deleteAccount.submit"
        onSubmit={deleteAccount}
        isSubmitDisabledUntilDirty
      />
      {ownedWorkspaces.length > 0 && (
        <OwnedWorkspaceList workspaces={ownedWorkspaces} />
      )}
    </div>
  )
}
