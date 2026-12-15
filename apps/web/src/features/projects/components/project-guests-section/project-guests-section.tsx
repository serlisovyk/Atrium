import { useTranslation } from 'react-i18next'
import { Card, LoadError, SkeletonList } from '@atrium/ui'
import { HelpTopicLink } from '@shared/components/help-topic-link'
import { HELP_SECTION_ID, SKELETON_LIST_ROWS } from '@shared/constants'
import { FormError } from '@shared/forms'
import { useProjectGuestActions, useProjectGuests } from '../../hooks'
import { AvailableGuestList } from '../available-guest-list'
import { ProjectGuestList } from '../project-guest-list'
import { ProjectGuestRowSkeleton } from '../project-guest-row-skeleton'

export function ProjectGuestsSection() {
  const { t } = useTranslation()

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
    <Card
      title={t('projects.guests.title')}
      footer={
        <HelpTopicLink section={HELP_SECTION_ID.WORKSPACES}>
          {t('help.topics.guests')}
        </HelpTopicLink>
      }
    >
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
    </Card>
  )
}
