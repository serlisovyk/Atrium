import remarkGfm from 'remark-gfm'
import { remarkMentions } from '../utils/remark-mentions'

export const MARKDOWN_PLUGINS = [remarkGfm, remarkMentions]
