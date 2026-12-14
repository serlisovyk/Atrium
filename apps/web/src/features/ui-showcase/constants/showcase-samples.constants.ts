import type { Language } from '@shared/i18n'
import type { ShowcaseSamples } from '../types'

export const SHOWCASE_SAMPLES: Record<Language, ShowcaseSamples> = {
  uk: {
    title: 'Оновити сторінку',
    description: 'Короткий опис того, що відбувається на цьому екрані.',
    longText:
      'Дуже довга назва завдання, яка не вміщується в один рядок і має акуратно перенестися на наступний, не ламаючи розмітку навколо.',
    longWord: 'Надзвичайноподовженеслововбезжодногопробілудлявпертоготекстурядка',
    people: ['Ада Лавлейс', 'Грейс Гоппер', 'Алан Тюрінг', 'Маргарет Гамільтон'],
    options: ['Очікує', 'У роботі', 'На перевірці', 'Готово'],
    query: 'роб',
    days: ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Нд'],
    dayAxis: 'День',
    countAxis: 'Завдання',
  },
  en: {
    title: 'Refresh the page',
    description: 'A short description of what happens on this screen.',
    longText:
      'A very long task title that does not fit on one line and has to wrap neatly onto the next one without breaking the markup around it.',
    longWord: 'Supercalifragilisticexpialidociousandthenalongwordwithnospacesatall',
    people: ['Ada Lovelace', 'Grace Hopper', 'Alan Turing', 'Margaret Hamilton'],
    options: ['Backlog', 'In progress', 'In review', 'Done'],
    query: 'pro',
    days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
    dayAxis: 'Day',
    countAxis: 'Tasks',
  },
}
