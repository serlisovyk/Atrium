import type { SubmitEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { ADMIN_USERS_SEARCH_MAX_LENGTH } from '@atrium/shared'
import { Button, TextField } from '@atrium/ui'
import type { AdminUsersSearchProps } from '../../types'
import styles from './admin-users-search.module.css'

export function AdminUsersSearch({ searchTerm, onSearch }: AdminUsersSearchProps) {
  const { t } = useTranslation()

  const handleSubmit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault()

    const value = new FormData(event.currentTarget).get('searchTerm')

    if (typeof value !== 'string') return

    onSearch(value.trim() || undefined)
  }

  return (
    <form
      key={searchTerm}
      role="search"
      className={styles.search}
      onSubmit={handleSubmit}
    >
      <TextField
        className={styles.field}
        label={t('admin.users.search.label')}
        type="search"
        name="searchTerm"
        defaultValue={searchTerm}
        maxLength={ADMIN_USERS_SEARCH_MAX_LENGTH}
        autoComplete="off"
      />
      <Button type="submit" variant="secondary">
        {t('admin.users.search.submit')}
      </Button>
    </form>
  )
}
