import { useTranslation } from 'react-i18next'
import { Card, LoadError, SkeletonList } from '@atrium/ui'
import { HelpTopicLink } from '@shared/components/help-topic-link'
import { HELP_SECTION_ID, SKELETON_LIST_ROWS } from '@shared/constants'
import { useProjectLabels } from '../../hooks'
import { CreateLabelControl } from '../create-label-control'
import { LabelList } from '../label-list'
import { LabelRowSkeleton } from '../label-row-skeleton'

export function ProjectLabelsSection() {
  const { t } = useTranslation()

  const { labels, isArchived, isPending, isFailed, refetch } = useProjectLabels()

  const isEmpty = !isPending && !isFailed && labels.length === 0

  return (
    <Card
      title={t('labels.title')}
      footer={
        <HelpTopicLink section={HELP_SECTION_ID.PROJECTS}>
          {t('help.topics.labels')}
        </HelpTopicLink>
      }
    >
      {isArchived && <p>{t('labels.archived')}</p>}
      {!isArchived && <CreateLabelControl />}
      {isPending && (
        <SkeletonList label={t('labels.loading')} count={SKELETON_LIST_ROWS}>
          <LabelRowSkeleton />
        </SkeletonList>
      )}
      {isFailed && (
        <LoadError
          message={t('labels.loadError')}
          retryLabel={t('common.retry')}
          onRetry={refetch}
        />
      )}
      {isEmpty && <p>{t('labels.empty')}</p>}
      {!isPending && !isFailed && !isEmpty && (
        <LabelList labels={labels} isReadOnly={isArchived} />
      )}
    </Card>
  )
}
