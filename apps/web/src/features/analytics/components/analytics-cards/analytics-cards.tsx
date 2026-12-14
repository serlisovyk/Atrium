import { useTranslation } from 'react-i18next'
import { useAnalyticsCards } from '../../hooks'
import type { AnalyticsCardsProps } from '../../types'
import { AnalyticsCard } from '../analytics-card'
import styles from './analytics-cards.module.css'

export function AnalyticsCards({ analytics }: AnalyticsCardsProps) {
  const { t } = useTranslation()

  const cards = useAnalyticsCards(analytics)

  return (
    <dl aria-label={t('analytics.cards.label')} className={styles.cards}>
      {cards.map((card) => (
        <AnalyticsCard key={card.id} card={card} />
      ))}
    </dl>
  )
}
