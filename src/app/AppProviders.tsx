import { QueryClientProvider, type QueryClient } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import { AuthProvider } from '@/features/auth'
import { CelebrationProvider } from '@/shared/ui/celebration'
import { SplashProvider } from '@/shared/ui/splash'

export function AppProviders({ client, children }: { client: QueryClient; children: ReactNode }) {
  return (
    <QueryClientProvider client={client}>
      <AuthProvider>
        <CelebrationProvider>
          {/* Above the router so the sign-in splash survives the route change into the app. */}
          <SplashProvider>{children}</SplashProvider>
        </CelebrationProvider>
      </AuthProvider>
    </QueryClientProvider>
  )
}
