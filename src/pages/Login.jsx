import { Loader2 } from 'lucide-react'
import { useState } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import { authApi } from '@/api'
import { USE_MOCK } from '@/api/client'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Field'
import { LogoMark } from '@/components/ui/Logo'
import { useAuthed } from '@/hooks/useAuth'
import { setToken } from '@/lib/auth'
import { PasswordInput } from '@/pages/account/Profile'

// Подсказка с данными администратора на странице входа.
// Включается в .env: VITE_LOGIN_HINT_EMAIL и VITE_LOGIN_HINT_PASSWORD; пустые значения — подсказки нет.
// В демо-режиме (мок-данные) подсказка демо-входа показывается всегда.
const HINT = (() => {
  const email = import.meta.env.VITE_LOGIN_HINT_EMAIL || (USE_MOCK ? 'admin@example.com' : '')
  const password = import.meta.env.VITE_LOGIN_HINT_PASSWORD || (USE_MOCK ? 'password' : '')
  return email && password ? { email, password } : null
})()

export default function Login() {
  const authed = useAuthed()
  const navigate = useNavigate()
  const location = useLocation()
  const from = location.state?.from && location.state.from !== '/login' ? location.state.from : '/'
  const [form, setForm] = useState({ email: '', password: '' })
  const [errors, setErrors] = useState({})
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(false)

  if (authed) return <Navigate to={from} replace />

  const set = (k) => (e) => { setForm((f) => ({ ...f, [k]: e.target.value })); setErrors((x) => ({ ...x, [k]: '' })); setMessage('') }

  const submit = async (e) => {
    e.preventDefault()
    const errs = {}
    if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) errs.email = 'Введите эл. почту'
    if (!form.password) errs.password = 'Введите пароль'
    setErrors(errs)
    if (Object.keys(errs).length) return
    setLoading(true)
    try {
      const { token } = await authApi.login({ email: form.email.trim(), password: form.password })
      setToken(token)
      navigate(from, { replace: true })
    } catch (err) {
      setMessage(err.status === 429 ? 'Слишком много попыток. Подождите минуту.' : err.message || 'Не удалось войти')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex min-h-screen">
      <aside className="hidden w-[42%] flex-col justify-between bg-sidebar p-10 text-white lg:flex">
        <div className="flex items-center gap-3">
          <LogoMark className="h-10 w-12" />
          <span className="text-lg font-bold">SkladPro</span>
        </div>
        <div>
          <h2 className="text-3xl font-bold leading-tight">CRM для склада<br />и фулфилмента</h2>
          <p className="mt-3 max-w-sm text-sm text-white/70">Приёмка, коробки, клиенты, заявки и документы в одном окне.</p>
        </div>
        <p className="text-xs text-white/50">© {new Date().getFullYear()} SkladPro</p>
      </aside>

      <main className="flex flex-1 items-center justify-center p-4">
        <form onSubmit={submit} noValidate className="w-full max-w-[400px] rounded-2xl bg-white p-6 shadow-sm sm:p-8">
          <div className="mb-6 flex items-center gap-2 lg:hidden">
            <LogoMark className="h-8 w-9" /><span className="text-base font-bold">SkladPro</span>
          </div>
          <h1 className="text-xl font-bold">Вход</h1>
          <p className="mt-1 text-sm text-muted">Войдите, чтобы продолжить работу</p>

          <div className="mt-6 space-y-4">
            <Input label="Эл. почта" type="email" autoComplete="username" autoFocus value={form.email} onChange={set('email')} error={errors.email} />
            <PasswordInput label="Пароль" autoComplete="current-password" value={form.password} onChange={set('password')} error={errors.password} />
          </div>

          {message && <p role="alert" className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-danger">{message}</p>}

          <Button type="submit" size="lg" className="mt-6 w-full" disabled={loading}>
            {loading && <Loader2 className="h-4 w-4 animate-spin" />} Войти
          </Button>

          {HINT && (
            <div className="mt-4 rounded-lg bg-primary-soft px-3 py-2.5 text-center text-xs text-ink/80" data-testid="login-hint">
              <div className="mb-1 font-semibold text-primary">Вход для администратора</div>
              <div>Эл. почта: <span className="font-semibold">{HINT.email}</span></div>
              <div>Пароль: <span className="font-semibold">{HINT.password}</span></div>
              <button
                type="button"
                onClick={() => { setForm({ email: HINT.email, password: HINT.password }); setErrors({}); setMessage('') }}
                className="mt-1.5 font-semibold text-primary hover:underline"
              >
                Подставить данные
              </button>
            </div>
          )}
        </form>
      </main>
    </div>
  )
}
