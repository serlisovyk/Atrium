import { useId } from 'react'
import { useTranslation } from 'react-i18next'
import { LoadError, SkeletonList } from '@atrium/ui'
import { SKELETON_LIST_ROWS } from '@shared/constants'
import { FormError } from '@shared/forms'
import { useProjectGuestActions, useProjectGuests } from '../../hooks'
import { AvailableGuestList } from '../available-guest-list'
import { ProjectGuestList } from '../project-guest-list'
import { ProjectGuestRowSkeleton } from '../project-guest-row-skeleton'
import styles from './project-guests-section.module.css'

export function ProjectGuestsSection() {
  const { t } = useTranslation()

  const headingId = useId()

  const {
    guests,
    availableGuests,
    hasWorkspaceGuests,
    isReady,
    isPending,
    isFailed,
    refetch,
  } = useProjectGuests()

  const { errorKind, isPending: isActing, add, remove } = useProjectGuestActions()

  return (
    <section aria-labelledby={headingId} className={styles.section}>
      <h2 id={headingId} className={styles.title}>
        {t('projects.guests.title')}
      </h2>
      {isPending && (
        <SkeletonList
          label={t('projects.guests.loading')}
          count={SKELETON_LIST_ROWS}
        >
          <ProjectGuestRowSkeleton />
        </SkeletonList>
      )}
      {isFailed && (
        <LoadError
          message={t('projects.guests.loadError')}
          retryLabel={t('common.retry')}
          onRetry={refetch}
        />
      )}
      {errorKind && <FormError kind={errorKind} />}
      {isReady && (
        <>
          <ProjectGuestList
            guests={guests}
            isPending={isActing}
            onRemove={(userId) => void remove(userId)}
          />
          <AvailableGuestList
            guests={availableGuests}
            hasWorkspaceGuests={hasWorkspaceGuests}
            isPending={isActing}
            onAdd={(userId) => void add(userId)}
          />
        </>
      )}
    </section>
  )
}
