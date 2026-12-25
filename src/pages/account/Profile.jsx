import { useQueryClient } from '@tanstack/react-query'
import { Eye, EyeOff } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { profileApi } from '@/api'
import { keys, useApiMutation, useMe } from '@/hooks/queries'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Field'
import { Card, PageHeader, PageLoader } from '@/components/ui/Page'

export function PasswordInput(props) {
  const [show, setShow] = useState(false)
  return (
    <Input
      type={show ? 'text' : 'password'}
      autoComplete="new-password"
      right={<button type="button" onClick={() => setShow((v) => !v)} className="text-primary" aria-label={show ? "Скрыть пароль" : "Показать пароль"}>{show ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}</button>}
      {...props}
    />
  )
}

export default function Profile() {
  const { data: me, isLoading } = useMe()
  const qc = useQueryClient()
  const navigate = useNavigate()
  const [form, setForm] = useState(null)
  const [errors, setErrors] = useState({})

  useEffect(() => {
    if (!me) return
    const [lastName = '', firstName = ''] = (me.name || '').split(' ')
    setForm({ firstName: me.firstName ?? firstName, lastName: me.lastName ?? lastName, middleName: me.middleName || '', email: me.email || '', phone: me.phone || '', password: '', passwordConfirm: '' })
  }, [me])

  const save = useApiMutation(profileApi.update, {
    success: 'Профиль сохранён',
    onSuccess: (p) => { qc.setQueryData(keys.me, p); setForm((f) => ({ ...f, password: '', passwordConfirm: '' })) },
    onError: (e) => setErrors(e.errors || {}),
  })

  if (isLoading || !form) return <PageLoader />
  const field = (k) => ({ name: k, value: form[k], error: errors[k], onChange: (e) => setForm((f) => ({ ...f, [k]: e.target.value })) })

  const submit = (e) => {
    e.preventDefault()
    const errs = {}
    if (!form.firstName.trim()) errs.firstName = 'Введите имя'
    if (!form.lastName.trim()) errs.lastName = 'Введите фамилию'
    if (!/^\S+@\S+\.\S+$/.test(form.email)) errs.email = 'Некорректная почта'
    if (!/^\d{10,15}$/.test(form.phone)) errs.phone = '10–15 цифр'
    if (form.password && form.password.length < 6) errs.password = 'Минимум 6 символов'
    if (form.password !== form.passwordConfirm) errs.passwordConfirm = 'Пароли не совпадают'
    setErrors(errs)
    if (!Object.keys(errs).length) save.mutate(form)
  }

  return (
    <>
      <PageHeader title="Профиль" />
      <Card>
        <form onSubmit={submit} noValidate>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Input label="Имя" required {...field('firstName')} />
            <Input label="Фамилия" required {...field('lastName')} />
            <Input label="Отчество" {...field('middleName')} />
            <Input label="Эл. почта" required type="email" {...field('email')} />
            <Input label="Номер телефона" required inputMode="numeric" {...field('phone')} />
            <PasswordInput label="Пароль" placeholder="Оставьте пустым, чтобы не менять" {...field('password')} />
            <PasswordInput label="Подтвердите пароль" {...field('passwordConfirm')} />
          </div>
          <div className="mt-5 flex gap-2.5">
            <Button type="button" variant="soft" className="min-w-[88px]" onClick={() => navigate(-1)}>Отменить</Button>
            <Button type="submit" className="min-w-[94px]" loading={save.isPending}>Сохранить</Button>
          </div>
        </form>
      </Card>
    </>
  )
}
