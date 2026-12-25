import { useQueryClient } from '@tanstack/react-query'
import { useEffect } from 'react'
import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuthed } from '@/hooks/useAuth'

/** Пускает внутрь только с токеном, иначе — на /login с возвратом на исходную страницу */
export function RequireAuth() {
  const authed = useAuthed()
  const location = useLocation()
  const qc = useQueryClient()

  // после выхода чистим кэш, чтобы данные прошлого пользователя не мелькнули следующему
  useEffect(() => { if (!authed) qc.clear() }, [authed, qc])

  if (!authed) return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />
  return <Outlet />
}
