import type { ExtraProps } from 'react-markdown'

export type MarkdownNode = NonNullable<ExtraProps['node']>

export type MarkdownNodeChild = MarkdownNode['children'][number]
