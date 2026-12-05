import { createFileRoute } from '@tanstack/react-router'
import { Shell } from '@app/layout'

export const Route = createFileRoute('/_shell')({ component: Shell })
