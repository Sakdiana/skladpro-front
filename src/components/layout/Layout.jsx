import { Suspense, useEffect, useState } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { ErrorBoundary } from '@/components/ErrorBoundary'
import { Header } from './Header'
import { Sidebar } from './Sidebar'
import { PageSkeleton } from '@/components/ui/Skeleton'
import { useRefreshing } from '@/lib/refresh'
import { preloadPages } from '@/lib/preload'

export function Layout() {
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem('sidebar-collapsed') === '1')
  const [mobileOpen, setMobileOpen] = useState(false)
  const refreshing = useRefreshing()
  const { pathname } = useLocation()
  useEffect(() => { if (import.meta.env.MODE !== 'test') preloadPages() }, [])

  const toggle = () =>
    setCollapsed((v) => {
      localStorage.setItem('sidebar-collapsed', v ? '0' : '1')
      return !v
    })

  return (
    <div className="flex min-h-screen">
      <Sidebar collapsed={collapsed} onToggle={toggle} mobileOpen={mobileOpen} onCloseMobile={() => setMobileOpen(false)} />
      <div className="flex min-w-0 flex-1 flex-col">
        <Header onOpenMenu={() => setMobileOpen(true)} />
        <main className="flex-1 px-3 py-4 md:px-5 md:py-6">
          {refreshing && <PageSkeleton />}
          {/* Страница остаётся смонтированной, пока показан skeleton, чтобы не терять состояние */}
          <div className={refreshing ? 'hidden' : undefined}>
            <ErrorBoundary resetKey={pathname}>
              <Suspense fallback={<PageSkeleton />}>
                <Outlet />
              </Suspense>
            </ErrorBoundary>
          </div>
        </main>
      </div>
    </div>
  )
}
