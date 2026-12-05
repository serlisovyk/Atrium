import { useMatch } from '@tanstack/react-router'

export function useOpenWorkspace() {
  return useMatch({
    from: '/_shell/w/$slug',
    shouldThrow: false,
    select: ({ loaderData }) => loaderData?.workspace,
  })
}
