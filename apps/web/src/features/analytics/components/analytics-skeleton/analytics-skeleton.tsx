import { useTranslation } from 'react-i18next'
import { Skeleton, SkeletonList } from '@atrium/ui'
import { SKELETON_CARDS } from '../../constants'
import styles from './analytics-skeleton.module.css'

export function AnalyticsSkeleton() {
  const { t } = useTranslation()

  return (
    <div className={styles.skeleton}>
      <SkeletonList label={t('analytics.loading')} count={SKELETON_CARDS}>
        <Skeleton shape="block" />
      </SkeletonList>
      <Skeleton shape="block" />
    </div>
  )
}
