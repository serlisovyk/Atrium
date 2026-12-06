import type { ButtonProps } from '../../types'
import styles from './button.module.css'

export function Button(props: ButtonProps) {
  const { variant = 'secondary', className, ...rest } = props

  const classNames = [styles.button, className].filter(Boolean).join(' ')

  if (rest.href !== undefined) {
    return <a {...rest} className={classNames} data-variant={variant} />
  }

  return (
    <button
      {...rest}
      type={rest.type ?? 'button'}
      className={classNames}
      data-variant={variant}
    />
  )
}
