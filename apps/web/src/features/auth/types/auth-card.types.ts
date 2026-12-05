import type { PropsWithChildren } from 'react'
import type { ROUTES } from '@shared/config'

export interface AuthCardProps extends PropsWithChildren {
  title: string
  footerText: string
  footerLinkLabel: string
  footerLinkTo: typeof ROUTES.LOGIN | typeof ROUTES.REGISTER
}
