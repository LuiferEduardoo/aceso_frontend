import type { RouteObject } from 'react-router'
import { AuthLayout, ForgotPasswordPage, LoginPage, RegisterPage, ResetPasswordPage } from '@/features/auth'
import { gymRoutes } from '@/features/gym/routes'
import { healthRoutes } from '@/features/health/routes'
import { plannerRoutes } from '@/features/planner/routes'
import { runningRoutes } from '@/features/running/routes'
import { settingsRoutes } from '@/features/settings/routes'
import { redirectTo } from '@/shared/lib/redirect'
import { AppShell } from './AppShell'
import { NotFoundPage } from './NotFoundPage'
import { ProtectedRoute, PublicOnlyRoute } from './ProtectedRoute'

export const routes: RouteObject[] = [
  {
    // Shared layout so the brand panel stays mounted (and animates) between the auth screens.
    Component: AuthLayout,
    children: [
      {
        Component: PublicOnlyRoute,
        children: [
          { path: '/login', Component: LoginPage },
          { path: '/register', Component: RegisterPage },
          { path: '/forgot-password', Component: ForgotPasswordPage },
        ],
      },
      // Open with or without a session: a signed-in user may follow a reset email too (the
      // backend revokes every session on success and the page signs out locally).
      { path: '/reset-password', Component: ResetPasswordPage },
    ],
  },
  {
    Component: ProtectedRoute,
    children: [
      {
        path: '/',
        Component: AppShell,
        children: [{ index: true, Component: redirectTo('/gym') }, gymRoutes, runningRoutes, healthRoutes, plannerRoutes, settingsRoutes],
      },
    ],
  },
  { path: '*', Component: NotFoundPage },
]
