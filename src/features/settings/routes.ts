import type { RouteObject } from 'react-router'
import { lazyPage } from '@/shared/lib/lazyRoute'

export const settingsRoutes: RouteObject = {
  path: 'settings',
  lazy: lazyPage(() => import('./pages/SettingsPage'), (m) => m.SettingsPage),
}
