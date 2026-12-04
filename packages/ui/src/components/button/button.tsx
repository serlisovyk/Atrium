import type { ButtonHTMLAttributes } from 'react'
import styles from './button.module.css'

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost'
}

export function Button(props: ButtonProps) {
  const { variant = 'secondary', type = 'button', className, ...rest } = props
  const classNames = [styles.button, className].filter(Boolean).join(' ')

  return (
    <button {...rest} type={type} className={classNames} data-variant={variant} />
  )
}
