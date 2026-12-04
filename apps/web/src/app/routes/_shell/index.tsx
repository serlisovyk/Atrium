import { createFileRoute } from '@tanstack/react-router'
import { OverviewPage } from '@features/shell'

export const Route = createFileRoute('/_shell/')({ component: OverviewPage })
