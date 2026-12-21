import { renderHook } from '@testing-library/react'
import { describe, expect, test } from 'vitest'
import { i18n } from '@shared/i18n'
import { buildNotification } from '../../testing'
import { useNotificationText } from './use-notification-text'

function readText(overrides: Parameters<typeof buildNotification>[1], type: string) {
  const { result } = renderHook(() => useNotificationText())

  return result.current.getNotificationText({
    ...buildNotification(1, overrides),
    type,
  })
}

describe('useNotificationText', () => {
  test.each([
    ['task_assigned', 'Вас призначено на WEB-12 Fix the login'],
    ['task_status_changed', 'Змінено статус задачі WEB-12 Fix the login'],
    ['task_commented', 'Новий коментар у WEB-12 Fix the login'],
    ['comment_mention', 'Вас згадали в WEB-12 Fix the login'],
    ['task_due_soon', 'Завтра термін WEB-12 Fix the login'],
    ['task_overdue', 'Термін WEB-12 Fix the login минув'],
    ['project_guest_added', 'Вас додано гостем до проєкту Website'],
    ['invite_accepted', 'Прийнято запрошення до простору Ada Lab'],
  ])('writes %s in Ukrainian', (type, text) => {
    expect(readText({}, type)).toBe(text)
  })

  test.each([
    [2, 'Вас призначено на WEB-12 Fix the login (2 рази)'],
    [5, 'Вас призначено на WEB-12 Fix the login (5 разів)'],
    [21, 'Вас призначено на WEB-12 Fix the login (21 раз)'],
  ])('says a collapsed assignment happened %i times', (count, text) => {
    expect(readText({ data: { count } }, 'task_assigned')).toBe(text)
  })

  test.each([
    [2, 'Вас згадали в WEB-12 Fix the login (2 рази)'],
    [5, 'Вас згадали в WEB-12 Fix the login (5 разів)'],
    [21, 'Вас згадали в WEB-12 Fix the login (21 раз)'],
  ])('says a collapsed mention happened %i times', (count, text) => {
    expect(readText({ data: { count } }, 'comment_mention')).toBe(text)
  })

  test.each([
    [1, 'Новий коментар у WEB-12 Fix the login'],
    [2, '2 нових коментарі у WEB-12 Fix the login'],
    [3, '3 нових коментарі у WEB-12 Fix the login'],
    [5, '5 нових коментарів у WEB-12 Fix the login'],
    [21, '21 новий коментар у WEB-12 Fix the login'],
  ])('counts %i comments with the Ukrainian plural form', (count, text) => {
    expect(readText({ data: { count } }, 'task_commented')).toBe(text)
  })

  test.each([
    [3, '3 зміни статусу задачі WEB-12 Fix the login'],
    [7, '7 змін статусу задачі WEB-12 Fix the login'],
  ])('counts %i status changes', (count, text) => {
    expect(readText({ data: { count } }, 'task_status_changed')).toBe(text)
  })

  test('ignores a count on a type that has no task', () => {
    expect(readText({ data: { count: 4 } }, 'invite_accepted')).toBe(
      'Прийнято запрошення до простору Ada Lab',
    )
  })

  test('writes a dash for an object that is gone', () => {
    expect(readText({ task: null }, 'task_assigned')).toBe('Вас призначено на —')
  })

  test('writes a generic text for an unknown type', () => {
    expect(readText({}, 'something_new')).toBe('Нове сповіщення')
  })

  test('writes the collapsed text in English', async () => {
    await i18n.changeLanguage('en')

    expect(readText({}, 'comment_mention')).toBe(
      'You were mentioned in WEB-12 Fix the login',
    )
    expect(readText({ data: { count: 3 } }, 'comment_mention')).toBe(
      'You were mentioned in WEB-12 Fix the login (3 times)',
    )

    expect(readText({}, 'task_due_soon')).toBe(
      'The due date of WEB-12 Fix the login is tomorrow',
    )
    expect(readText({}, 'task_overdue')).toBe(
      'The due date of WEB-12 Fix the login has passed',
    )

    expect(readText({ data: { count: 3 } }, 'task_commented')).toBe(
      '3 new comments on WEB-12 Fix the login',
    )
  })
})
