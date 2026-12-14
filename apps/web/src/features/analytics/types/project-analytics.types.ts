import type { AnalyticsSprints, AnalyticsWeek } from '@atrium/shared'
import type { AnalyticsSummary } from './analytics-summary.types'
import type { AnalyticsWorkloadSummary } from './analytics-workload.types'
import type { AnalyticsCardData } from './analytics-card.types'
import type { DistributionItem } from './distribution-item.types'

export interface ProjectAnalyticsProps {
  projectKey: string
}

export interface AnalyticsContentProps {
  analytics: AnalyticsSummary
  projectKey: string
}

export interface AnalyticsPeriodSwitchProps {
  weeks: number
  onChange: (value: string) => void
}

export interface AnalyticsCardsProps {
  analytics: AnalyticsSummary
}

export interface AnalyticsCardProps {
  card: AnalyticsCardData
}

export interface AnalyticsDistributionsProps {
  tasks: AnalyticsSummary['tasks']
}

export interface AnalyticsDistributionProps {
  title: string
  items: readonly DistributionItem[]
  total: number
}

export interface AnalyticsThroughputProps {
  throughput: readonly AnalyticsWeek[]
}

export interface AnalyticsSprintsProps {
  projectKey: string
  sprints: AnalyticsSprints
  today: string
}

export interface AnalyticsWorkloadProps {
  projectKey: string
}

export interface AnalyticsWorkloadTableProps {
  workload: AnalyticsWorkloadSummary
}
