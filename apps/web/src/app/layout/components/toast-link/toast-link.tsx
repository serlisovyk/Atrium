import { useRouter } from '@tanstack/react-router'
import type { MouseEvent } from 'react'
import type { ToastLinkProps } from '@app/types'
import styles from './toast-link.module.css'

export function ToastLink({ link }: ToastLinkProps) {
  const router = useRouter()

  const handleClick = (event: MouseEvent<HTMLAnchorElement>) => {
    const { button, altKey, ctrlKey, metaKey, shiftKey } = event

    if (button !== 0 || altKey || ctrlKey || metaKey || shiftKey) return

    event.preventDefault()
    router.history.push(link.href)
  }

  return (
    <a href={link.href} className={styles.link} onClick={handleClick}>
      {link.label}
    </a>
  )
}
