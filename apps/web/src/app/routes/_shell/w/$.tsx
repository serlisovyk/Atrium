import { createFileRoute, redirect } from '@tanstack/react-router'

const OLD_PREFIX = /^\/w(?=[/?#]|$)/

export const Route = createFileRoute('/_shell/w/$')({
  beforeLoad: ({ location }) => {
    const href = location.href.replace(OLD_PREFIX, '/workspaces')

    throw redirect({ href, replace: true })
  },
})
