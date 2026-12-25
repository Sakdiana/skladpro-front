import { ChevronLeft, ChevronRight, X } from 'lucide-react'
import { useQuery } from '@tanstack/react-query'
import { NavLink } from 'react-router-dom'
import { dashboardApi } from '@/api'
import { keys, useSettings } from '@/hooks/queries'
import { cn } from '@/lib/utils'
import { MENU } from '@/lib/menu'
import { Logo } from '@/components/ui/Logo'

export function Sidebar({ collapsed, onToggle, mobileOpen, onCloseMobile }) {
  const { data: settings } = useSettings()
  const { data: dashboard } = useQuery({ queryKey: keys.dashboard, queryFn: dashboardApi.get })
  // Счётчики в меню берутся из реальных данных; при нуле бейдж не показывается
  const counts = { fbsNew: dashboard?.fbs?.totals?.new ?? 0 }
  const items = MENU.filter((m) => settings?.menu?.[m.key] !== false).map((m) => ({ ...m, badge: m.badgeKey ? counts[m.badgeKey] : m.badge }))
  const bg = { backgroundColor: settings?.color || '#282735' }

  return (
    <>
      {/* Десктоп */}
      <aside
        style={bg}
        className={cn(
          'no-print sticky top-0 hidden h-screen shrink-0 flex-col text-white/85 transition-[width] duration-200 lg:flex',
          collapsed ? 'w-[60px]' : 'w-[200px]',
        )}
      >
        <button
          onClick={onToggle}
          className={cn('absolute top-3 text-white/80 hover:text-white', collapsed ? 'left-1/2 -translate-x-1/2' : 'right-3')}
          aria-label={collapsed ? 'Развернуть меню' : 'Свернуть меню'}
        >
          {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
        </button>
        <div className={cn('flex justify-center', collapsed ? 'pb-6 pt-9' : 'pb-8 pt-5')}>
          <Logo collapsed={collapsed} />
        </div>
        <Nav items={items} collapsed={collapsed} />
      </aside>

      {/* Мобильный drawer */}
      <div className={cn('no-print fixed inset-0 z-40 lg:hidden', mobileOpen ? 'pointer-events-auto' : 'pointer-events-none')}>
        <div className={cn('absolute inset-0 bg-black/40 transition-opacity', mobileOpen ? 'opacity-100' : 'opacity-0')} onClick={onCloseMobile} />
        <aside
          style={bg}
          className={cn('absolute inset-y-0 left-0 flex w-[220px] flex-col text-white/85 shadow-2xl transition-transform duration-200', mobileOpen ? 'translate-x-0' : '-translate-x-full')}
        >
          <button onClick={onCloseMobile} className="absolute right-3 top-3 text-white/80" aria-label="Закрыть меню">
            <X className="h-4 w-4" />
          </button>
          <div className="flex justify-center pb-7 pt-5">
            <Logo />
          </div>
          <Nav items={items} onNavigate={onCloseMobile} />
        </aside>
      </div>
    </>
  )
}

function Nav({ items, collapsed, onNavigate }) {
  return (
    <nav className={cn('flex flex-1 flex-col gap-1 overflow-y-auto scrollbar-thin', collapsed ? 'px-2' : 'px-3')}>
      {items.map(({ key, label, to, icon: Icon, badge }) => (
        <NavLink
          key={key}
          to={to}
          end={to === '/'}
          onClick={onNavigate}
          className={({ isActive }) =>
            cn(
              'group relative flex items-center rounded-lg text-xs transition-colors',
              collapsed ? 'h-10 justify-center' : 'h-9 gap-2.5 px-2.5',
              isActive ? 'bg-primary text-white' : 'hover:bg-white/8 hover:text-white',
            )
          }
        >
          <Icon className="h-[18px] w-[18px] shrink-0" strokeWidth={1.6} />
          {!collapsed && <span className="truncate">{label}</span>}
          {badge > 0 && (
            <span className={cn('flex items-center justify-center rounded-full bg-badge font-semibold text-white', collapsed ? 'absolute right-0.5 top-0.5 h-3.5 min-w-3.5 px-0.5 text-[10px]' : 'ml-auto h-4 min-w-4 px-1 text-[11px]')}>
              {badge}
            </span>
          )}
          {collapsed && (
            <span className="pointer-events-none absolute left-full z-50 ml-2 whitespace-nowrap rounded-md bg-primary px-2 py-1 text-[13px] text-white opacity-0 shadow-lg transition-opacity group-hover:opacity-100">
              {label}
            </span>
          )}
        </NavLink>
      ))}
    </nav>
  )
}
