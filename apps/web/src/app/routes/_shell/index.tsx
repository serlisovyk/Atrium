import { createFileRoute } from '@tanstack/react-router'
import { OverviewPage } from '@app/pages'

export const Route = createFileRoute('/_shell/')({ component: OverviewPage })
