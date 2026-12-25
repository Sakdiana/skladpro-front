import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Bell, CircleUserRound, LogOut, Menu, RotateCcw, Settings } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { authApi, notificationsApi } from '@/api'
import { clearToken } from '@/lib/auth'
import { keys, useMe } from '@/hooks/queries'
import { fmtDateTime } from '@/components/ui/Extra'
import { cn, initials } from '@/lib/utils'
import { LogoMark } from '@/components/ui/Logo'
import { useToast } from '@/components/ui/Toast'
import { Skeleton } from '@/components/ui/Skeleton'
import { setRefreshing, useRefreshing } from '@/lib/refresh'

export function Header({ onOpenMenu }) {
  const { data: me } = useMe()
  const qc = useQueryClient()
  const toast = useToast()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const [spin, setSpin] = useState(false)
  const refreshing = useRefreshing()
  const ref = useRef(null)

  useEffect(() => {
    const close = (e) => ref.current && !ref.current.contains(e.target) && setOpen(false)
    document.addEventListener('mousedown', close)
    return () => document.removeEventListener('mousedown', close)
  }, [])

  const refresh = async () => {
    if (spin) return
    setSpin(true)
    setRefreshing(true)
    const minSpin = new Promise((r) => setTimeout(r, 900))
    try {
      await Promise.all([qc.invalidateQueries(), minSpin])
      toast.success('Данные обновлены')
    } catch {
      await minSpin
      toast.error('Не удалось обновить данные')
    } finally {
      setSpin(false)
      setRefreshing(false)
    }
  }

  const circle = 'flex h-8 w-8 items-center justify-center rounded-full bg-page text-ink transition hover:bg-primary-soft'

  return (
    <header className="no-print sticky top-0 z-30 flex h-[60px] items-center gap-3 bg-white px-4 md:h-[64px] md:px-5">
      <div className="flex items-center gap-2 lg:hidden">
        <LogoMark className="h-7 w-8" />
        <button onClick={onOpenMenu} className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-white" aria-label="Открыть меню">
          <Menu className="h-4 w-4" />
        </button>
      </div>

      <div ref={ref} className="relative ml-auto flex items-center gap-2.5 lg:ml-0">
        {refreshing || !me ? (
          <div className="flex items-center gap-2.5" aria-busy="true">
            <Skeleton className="h-9 w-9 rounded-full" />
            <div className="hidden space-y-1.5 sm:block">
              <Skeleton className="h-2.5 w-20" />
              <Skeleton className="h-3.5 w-32" />
            </div>
          </div>
        ) : (
        <button onClick={() => setOpen((v) => !v)} className="flex items-center gap-2.5 text-left">
          <span className="flex h-9 w-9 items-center justify-center overflow-hidden rounded-full bg-primary-soft text-xs font-bold text-primary ring-2 ring-primary/30">
            {me?.avatar ? <img src={me.avatar} alt="" className="h-full w-full object-cover" /> : initials(me?.name)}
          </span>
          <span className="hidden sm:block">
            <span className="block text-[12px] text-muted">{me?.role || 'Клиент'}</span>
            <span className="flex items-center gap-1.5 text-[14px] font-bold">
              {me?.name || '...'}
              <span className="hidden items-center gap-1 text-muted md:flex">
                <CircleUserRound className="h-3.5 w-3.5" /><Settings className="h-3.5 w-3.5" />
              </span>
            </span>
          </span>
        </button>
        )}

        {open && (
          <div className="absolute right-0 top-11 z-40 w-48 rounded-xl bg-white p-2 shadow-xl ring-1 ring-line sm:left-0 sm:right-auto">
            <div className="border-b border-line px-2 pb-2">
              <div className="text-[12px] text-muted">{me?.role}</div>
              <div className="text-xs font-bold">{me?.name}</div>
            </div>
            {[
              { to: '/profile', label: 'Профиль', icon: CircleUserRound },
              { to: '/settings', label: 'Настройки', icon: Settings },
            ].map(({ to, label, icon: Icon }) => (
              <Link key={to} to={to} onClick={() => setOpen(false)} className="flex items-center gap-2 rounded-lg px-2 py-2 text-xs font-semibold hover:bg-page">
                <Icon className="h-4 w-4 text-muted" /> {label}
              </Link>
            ))}
          </div>
        )}
      </div>

      <div className="ml-auto flex items-center gap-2">
        <button onClick={refresh} disabled={spin} aria-busy={spin} className={cn(circle, spin && 'bg-primary-soft text-primary')} title="Обновить данные">
          <RotateCcw className={cn('h-4 w-4', spin && 'animate-refresh')} />
        </button>
        <NotificationsBell className={circle} />
        <button
          className={circle}
          title="Выйти"
          onClick={async () => {
            try { await authApi.logout() } catch { /* токен уже недействителен — всё равно выходим */ }
            clearToken()
            navigate('/login', { replace: true })
            toast.success('Вы вышли из системы')
          }}
        >
          <LogOut className="h-4 w-4" />
        </button>
      </div>
    </header>
  )
}

function NotificationsBell({ className }) {
  const [open, setOpen] = useState(false)
  const ref = useRef(null)
  const { data } = useQuery({ queryKey: [...keys.notifications, 'bell'], queryFn: () => notificationsApi.list({ filter: 'unread', limit: 5 }) })

  useEffect(() => {
    const close = (e) => ref.current && !ref.current.contains(e.target) && setOpen(false)
    document.addEventListener('mousedown', close)
    return () => document.removeEventListener('mousedown', close)
  }, [])

  return (
    <div ref={ref} className="relative">
      <button className={cn(className, 'relative')} title="Уведомления" onClick={() => setOpen((v) => !v)}>
        <Bell className="h-4 w-4 fill-ink" />
        {data?.unread > 0 && (
          <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-badge px-1 text-[11px] font-bold text-white ring-2 ring-white">{data.unread}</span>
        )}
      </button>
      {open && (
        <div className="absolute right-0 top-10 z-40 w-[260px] rounded-xl bg-white p-2 shadow-xl ring-1 ring-line">
          {data?.items.length ? data.items.map((n) => (
            <div key={n.id} className="border-b border-line px-2 py-2 last:border-0">
              <div className="text-[11px] text-muted">{fmtDateTime(n.date)}</div>
              <div className="text-[13px] leading-snug">{n.text}</div>
            </div>
          )) : <div className="px-2 py-4 text-center text-xs text-muted">Новых уведомлений нет</div>}
          <Link to="/notifications" onClick={() => setOpen(false)} className="block py-2 text-center text-xs font-semibold text-primary hover:underline">Показать все</Link>
        </div>
      )}
    </div>
  )
}
