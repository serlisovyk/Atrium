import { useRouter, type ErrorComponentProps } from '@tanstack/react-router'
import { useEffect } from 'react'
import { ErrorPage } from '@pages/error-page'
import { isStaleBundleError } from '../../utils/is-stale-bundle-error'
import { reloadOnce } from '../../utils/reload-once'

export function RouteError({ error, reset }: ErrorComponentProps) {
  const router = useRouter()

  useEffect(() => {
    console.error(error)

    if (isStaleBundleError(error)) reloadOnce()
  }, [error])

  const retry = () => {
    reset()
    void router.invalidate()
  }

  return <ErrorPage onRetry={retry} />
}
