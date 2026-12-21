import { useState } from 'react'
import { useSprintsQuery } from '@features/sprints'
import { getLocalDate } from '@shared/utils/get-local-date'
import { useWorkspace } from '@features/workspaces'
import { SPRINT_NONE } from '../../constants'
import { useSprintTimeReportQuery, useTimeReportQuery } from '../../queries'
import type { PeriodEdit } from '../../types'
import {
  adjustTimeReportPeriod,
  getCustomPeriod,
  getDefaultPeriod,
  getReportSprints,
  getShownDays,
  resolveTimeReportScope,
} from '../../utils'
import { useTimeReportSearch } from '../use-time-report-search'

export function useTimeReport(projectKey: string, hasSprints: boolean) {
  const { slug } = useWorkspace()

  const { search, change } = useTimeReportSearch()

  const [today] = useState(() => getLocalDate(new Date()))

  const sprintsQuery = useSprintsQuery(slug, projectKey, hasSprints)

  const allSprints = sprintsQuery.sprints ?? []

  const sprints = getReportSprints(allSprints)

  const sprint = resolveTimeReportScope(search, allSprints)

  const customPeriod = getCustomPeriod(search)

  const defaultPeriod = getDefaultPeriod(today)

  const isSprintsPending = hasSprints && sprintsQuery.isPending

  const isSprintReport = sprint !== null

  const sprintReport = useSprintTimeReportQuery(
    slug,
    projectKey,
    sprint?.id ?? '',
    isSprintReport,
  )

  const periodReport = useTimeReportQuery(
    slug,
    projectKey,
    customPeriod ?? defaultPeriod,
    !isSprintReport && !isSprintsPending,
  )

  const current = isSprintReport ? sprintReport : periodReport

  const { report } = current

  const days = getShownDays({ customPeriod, sprint, report, defaultPeriod })

  const hasSprintsFailed = hasSprints && sprintsQuery.isError

  const isPending = isSprintsPending || current.isPending

  const isFailed = (hasSprintsFailed || current.isError) && report === undefined

  const changeSprint = (sprintId: string) => {
    change({ sprint: sprintId, from: undefined, to: undefined })
  }

  const changeDay = (edit: PeriodEdit) => {
    if (edit.value === '') {
      change({ from: undefined, to: undefined })

      return
    }

    const shown = { from: days.from || edit.value, to: days.to || edit.value }

    change(adjustTimeReportPeriod(shown, edit))
  }

  const refetch = () => {
    if (hasSprints) void sprintsQuery.refetch()

    void current.refetch()
  }

  return {
    report,
    sprints,
    sprintValue: sprint?.id ?? SPRINT_NONE,
    days,
    isPending,
    isFailed,
    changeSprint,
    changeDay,
    refetch,
  }
}
