import { HeadContent } from '@tanstack/react-router'
import type { PropsWithChildren } from 'react'
import { useRefreshTitleOnLanguage } from '../../hooks'

export function TitleHost({ children }: PropsWithChildren) {
  useRefreshTitleOnLanguage()

  return (
    <>
      <HeadContent />
      {children}
    </>
  )
}
