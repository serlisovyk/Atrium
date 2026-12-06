import { z } from 'zod'

export const storedSidebarSchema = z.object({ isCollapsed: z.boolean() })
