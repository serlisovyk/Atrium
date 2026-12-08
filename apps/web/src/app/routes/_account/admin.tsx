import { createFileRoute, Outlet } from '@tanstack/react-router'
import { NotFoundPage } from '@pages/not-found-page'

export const Route = createFileRoute('/_account/admin')({
  component: Outlet,
  notFoundComponent: NotFoundPage,
})
