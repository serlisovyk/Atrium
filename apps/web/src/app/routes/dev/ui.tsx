import { lazy } from 'react'
import { createFileRoute, notFound } from '@tanstack/react-router'
import { NotFoundPage } from '@pages/not-found-page'

const UiShowcasePage = lazy(() =>
  import.meta.env.DEV
    ? import('@pages/ui-showcase-page').then((module) => ({
        default: module.UiShowcasePage,
      }))
    : Promise.reject(new Error('The showcase is for the dev server only')),
)

export const Route = createFileRoute('/dev/ui')({
  beforeLoad: () => {
    if (!import.meta.env.DEV) throw notFound()
  },
  component: UiShowcasePage,
  notFoundComponent: NotFoundPage,
})
