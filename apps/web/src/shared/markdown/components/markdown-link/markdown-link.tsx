import type { ComponentPropsWithoutRef } from 'react'

export function MarkdownLink({ children, href }: ComponentPropsWithoutRef<'a'>) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer">
      {children}
    </a>
  )
}
