import type { PropsWithChildren } from 'react'

export interface AuthCardProps extends PropsWithChildren {
  title: string
  footerText: string
  footerLinkLabel: string
  footerLinkTo: '/login' | '/register'
}
