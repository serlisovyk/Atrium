import { useNavigate } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { LANGUAGES, THEMES } from '@atrium/shared'
import { ROUTES } from '@shared/config'
import { getCurrentLanguage } from '@shared/i18n'
import { useLogout } from '@features/auth'
import { useSetLanguage, useSetTheme, useTheme } from '@features/preferences'
import { useOpenCreateTask } from '@features/tasks'
import { useOpenWorkspace } from '@features/workspaces'
import type { CommandRunners } from '../../types'
import { getNextValue } from '../../utils'

export function useCommandRunners(): CommandRunners {
  const { i18n } = useTranslation()

  const navigate = useNavigate()
  const workspace = useOpenWorkspace()
  const openCreateTask = useOpenCreateTask()
  const { logout } = useLogout()

  const theme = useTheme()
  const setTheme = useSetTheme()
  const setLanguage = useSetLanguage()

  const slug = workspace?.slug ?? ''

  const openProject = (key: string) => {
    return navigate({ to: ROUTES.PROJECT, params: { slug, key } })
  }

  return {
    newTask: (key) => {
      if (!key) {
        openCreateTask()

        return
      }

      void openProject(key).then(() => openCreateTask())
    },
    goProject: (key) => {
      if (key) void openProject(key)
    },
    goWorkspace: (targetSlug) => {
      if (targetSlug) {
        void navigate({ to: ROUTES.WORKSPACE, params: { slug: targetSlug } })
      }
    },
    myTasks: () => {
      void navigate({
        to: ROUTES.MY_TASKS,
        params: { slug },
        search: { view: undefined },
      })
    },
    workspaceSettings: () =>
      void navigate({ to: ROUTES.SETTINGS, params: { slug } }),
    account: () => void navigate({ to: ROUTES.ACCOUNT }),
    theme: () => {
      const next = getNextValue(THEMES, theme)

      if (next) setTheme(next)
    },
    language: () => {
      const next = getNextValue(LANGUAGES, getCurrentLanguage(i18n.language))

      if (next) setLanguage(next)
    },
    signOut: logout,
  }
}
