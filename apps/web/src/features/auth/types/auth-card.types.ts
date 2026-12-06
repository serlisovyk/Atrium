import type { PropsWithChildren } from 'react'
import type { ROUTES } from '@shared/config'

interface AuthCardBaseProps extends PropsWithChildren {
  title: string
}

interface AuthCardFooterProps extends AuthCardBaseProps {
  footerText: string
  footerLinkLabel: string
  footerLinkTo: typeof ROUTES.LOGIN | typeof ROUTES.REGISTER
}

interface AuthCardWithoutFooterProps extends AuthCardBaseProps {
  footerText?: undefined
  footerLinkLabel?: undefined
  footerLinkTo?: undefined
}

export type AuthCardProps = AuthCardFooterProps | AuthCardWithoutFooterProps
