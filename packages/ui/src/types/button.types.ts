import type { ComponentPropsWithRef } from 'react'

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger'

interface ButtonBaseProps {
  variant?: ButtonVariant
}

export interface ButtonAsButtonProps
  extends ComponentPropsWithRef<'button'>, ButtonBaseProps {
  href?: undefined
}

export interface ButtonAsLinkProps
  extends ComponentPropsWithRef<'a'>, ButtonBaseProps {
  href: string
}

export type ButtonProps = ButtonAsButtonProps | ButtonAsLinkProps
