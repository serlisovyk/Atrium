import { KeyRound } from 'lucide-react'
import { useId } from 'react'
import { useTranslation } from 'react-i18next'
import { EmptyState, ICON_STROKE_WIDTH, LoadError, SkeletonList } from '@atrium/ui'
import { ShowMoreButton } from '@shared/components/show-more-button'
import { SKELETON_LIST_ROWS } from '@shared/constants'
import { useAccessTokensQuery } from '../../queries'
import { AccessTokenRow } from '../access-token-row'
import { AccessTokenRowSkeleton } from '../access-token-row-skeleton'
import { CreateAccessTokenControl } from '../create-access-token-control'
import styles from './access-tokens-screen.module.css'

export function AccessTokensScreen() {
  const { t } = useTranslation()

  const headingId = useId()

  const { tokens, hasMore, isLoadingMore, isPending, isError, loadMore, refetch } =
    useAccessTokensQuery()

  const isEmpty = tokens?.length === 0

  return (
    <section aria-labelledby={headingId} className={styles.screen}>
      <header className={styles.header}>
        <h2 id={headingId} className={styles.title}>
          {t('accessTokens.list.title')}
        </h2>
        {tokens && <CreateAccessTokenControl />}
      </header>
      {isPending && (
        <SkeletonList
          label={t('accessTokens.list.loading')}
          count={SKELETON_LIST_ROWS}
        >
          <AccessTokenRowSkeleton />
        </SkeletonList>
      )}
      {isError && (
        <LoadError
          message={t('accessTokens.list.loadError')}
          retryLabel={t('common.retry')}
          onRetry={() => void refetch()}
        />
      )}
      {isEmpty && (
        <EmptyState
          title={t('accessTokens.list.empty.title')}
          description={t('accessTokens.list.empty.description')}
          icon={<KeyRound strokeWidth={ICON_STROKE_WIDTH} />}
        />
      )}
      {tokens && tokens.length > 0 && (
        <ul className={styles.list}>
          {tokens.map((token) => (
            <AccessTokenRow key={token.id} token={token} />
          ))}
        </ul>
      )}
      {hasMore && <ShowMoreButton isLoading={isLoadingMore} onClick={loadMore} />}
    </section>
  )
}
