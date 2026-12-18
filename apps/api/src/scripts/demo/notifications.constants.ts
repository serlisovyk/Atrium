import { OWNER, DESIGNER, DEVELOPER, BACKEND, STATUS } from './tracker.constants'
import { WEB_KEY } from './web-project.constants'

export const NOTIFICATIONS_WORKSPACE = 'zerno'

export const NOTIFICATIONS_PROJECT_KEY = WEB_KEY

export const NOTIFICATIONS_TASK = {
  TITLE: 'Узгодити палітру сайту з власником',
  ASSIGNEE: OWNER,
  AUTHOR: DESIGNER,
  COMMENTER: BACKEND,
  MOVER: DEVELOPER,
  STATUS: STATUS.DOING,
  COMMENTS: [
    'Скинув референси палітри в папку проєкту.',
    'Додав ще два варіанти для акцентного кольору.',
  ],
  MENTION_COMMENT: ['Погодьте, будь ласка, фінальну палітру, ', '.'],
} as const

export const NOTIFICATIONS_DAY = -1

export const NOTIFICATIONS_HOUR = 17
