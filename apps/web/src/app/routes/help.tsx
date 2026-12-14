import { createFileRoute } from '@tanstack/react-router'
import { HelpLayout } from '@app/layout'
import { helpSearchSchema } from '@features/help'

export const Route = createFileRoute('/help')({
  validateSearch: helpSearchSchema,
  component: HelpLayout,
})
