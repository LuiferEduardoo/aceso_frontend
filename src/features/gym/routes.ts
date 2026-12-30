import type { RouteObject } from 'react-router'
import { lazyPage } from '@/shared/lib/lazyRoute'
import { redirectTo } from '@/shared/lib/redirect'
import { GymLayout } from './components/GymLayout'

export const gymRoutes: RouteObject = {
  path: 'gym',
  Component: GymLayout,
  children: [
    { index: true, Component: redirectTo('/gym/sessions') },
    { path: 'sessions', lazy: lazyPage(() => import('./pages/SessionsCalendarPage'), (m) => m.SessionsCalendarPage) },
    { path: 'sessions/:sessionId', lazy: lazyPage(() => import('./pages/SessionDetailPage'), (m) => m.SessionDetailPage) },
    { path: 'routines', lazy: lazyPage(() => import('./pages/RoutinesPage'), (m) => m.RoutinesPage) },
    { path: 'routines/new', lazy: lazyPage(() => import('./pages/RoutineEditorPage'), (m) => m.RoutineEditorPage) },
    { path: 'routines/:routineId', lazy: lazyPage(() => import('./pages/RoutineEditorPage'), (m) => m.RoutineEditorPage) },
    {
      path: 'exercises/:exerciseId/history',
      lazy: lazyPage(() => import('./pages/ExerciseHistoryPage'), (m) => m.ExerciseHistoryPage),
    },
    { path: 'exercises/catalog', lazy: lazyPage(() => import('./pages/CatalogPage'), (m) => m.CatalogPage) },
    {
      path: 'exercises/catalog/credits',
      lazy: lazyPage(() => import('./pages/CatalogCreditsPage'), (m) => m.CatalogCreditsPage),
    },
    {
      path: 'exercises/catalog/:catalogId',
      lazy: lazyPage(() => import('./pages/CatalogEntryPage'), (m) => m.CatalogEntryPage),
    },
    { path: 'exercises', lazy: lazyPage(() => import('./pages/ExercisesPage'), (m) => m.ExercisesPage) },
  ],
}
