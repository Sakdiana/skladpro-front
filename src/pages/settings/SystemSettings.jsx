import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Eye, EyeOff } from 'lucide-react'
import { useEffect, useState } from 'react'
import { settingsApi } from '@/api'
import { keys, useApiMutation, useDebounce } from '@/hooks/queries'
import { Button } from '@/components/ui/Button'
import { Input, Select } from '@/components/ui/Field'
import { ImageUpload } from '@/components/ui/ImageUpload'
import { BackButton, Card, PageHeader, PageLoader } from '@/components/ui/Page'
import { Toggle } from '@/components/ui/Toggle'
import { MENU } from '@/lib/menu'

const ARCHIVE = [1, 3, 7, 14, 30].map((d) => ({ value: d, label: `Через ${d} ${d === 1 ? 'день' : d < 5 ? 'дня' : 'дней'}` }))
const INVOICE = [
  { value: 'generate', label: 'Генерировать' },
  { value: 'manual', label: 'Прикреплять вручную' },
  { value: 'off', label: 'Не отправлять' },
]

function TelegramCheck({ token }) {
  const t = useDebounce(token, 600)
  const { data, error, isFetching } = useQuery({
    queryKey: ['telegram-check', t],
    queryFn: () => settingsApi.checkTelegram(t),
    enabled: !!t,
    retry: false,
  })
  if (!t) return null
  if (isFetching) return <div className="mt-2 rounded-lg bg-page px-3 py-2 text-[13px] text-muted">Проверяем токен…</div>
  if (error) return <div className="mt-2 rounded-lg bg-red-50 px-3 py-2 text-[13px] text-danger">{error.message}</div>
  return (
    <div className="mt-2 rounded-lg bg-success-soft px-3 py-2 text-[13px] leading-relaxed">
      Name: {data?.name}<br />Username: {data?.username}
    </div>
  )
}

export default function SystemSettings() {
  const { data, isLoading } = useQuery({ queryKey: keys.settings, queryFn: settingsApi.get })
  const qc = useQueryClient()
  const [form, setForm] = useState(null)
  const [errors, setErrors] = useState({})
  const [showPass, setShowPass] = useState(false)

  useEffect(() => { if (data) setForm(data) }, [data])

  const save = useApiMutation(settingsApi.update, {
    success: 'Настройки сохранены',
    onSuccess: (s) => qc.setQueryData(keys.settings, s),
    onError: (e) => setErrors(e.errors || {}),
  })

  if (isLoading || !form) return <PageLoader />

  const set = (k) => (v) => setForm((f) => ({ ...f, [k]: v?.target ? v.target.value : v }))
  const field = (k) => ({ name: k, value: form[k] ?? '', onChange: set(k), error: errors[k] })

  const submit = () => {
    const errs = {}
    if (!form.programName.trim()) errs.programName = 'Введите наименование'
    if (!/^#[0-9a-f]{6}$/i.test(form.color)) errs.color = 'Цвет в формате #RRGGBB'
    if (form.smtpPort && !/^\d{1,5}$/.test(form.smtpPort)) errs.smtpPort = 'Число'
    if (form.imapPort && !/^\d{1,5}$/.test(form.imapPort)) errs.imapPort = 'Число'
    setErrors(errs)
    if (!Object.keys(errs).length) save.mutate({ ...form, archiveDays: Number(form.archiveDays) })
  }

  return (
    <>
      <PageHeader title="Настройки системы">
        <BackButton to="/settings" />
        <Button onClick={submit} loading={save.isPending} className="min-w-[120px]">Сохранить</Button>
      </PageHeader>

      <div className="space-y-4">
        <Card title="Общие настройки">
          <div className="grid gap-3 md:grid-cols-3">
            <ImageUpload label="Иконка" tone="purple" value={form.icon} onChange={set('icon')} />
            <ImageUpload label="Логотип" tone="green" value={form.logo} onChange={set('logo')} />
            <ImageUpload label="Иллюстрация" tone="orange" value={form.illustration} onChange={set('illustration')} />
          </div>
          <div className="mt-2 grid gap-x-3 gap-y-3.5 md:grid-cols-3">
            <Input label="Наименование программы" required {...field('programName')} />
            <Select label="Срок архивирования заявки" required help="Через сколько дней после завершения заявка уходит в архив." options={ARCHIVE} {...field('archiveDays')} />
            <Select label="Отправлять приемную накладную" options={INVOICE} {...field('invoiceMode')} />
            <div>
              <Input label="Цвет программы" {...field('color')} right={<input type="color" value={/^#[0-9a-f]{6}$/i.test(form.color) ? form.color : '#282735'} onChange={set('color')} className="h-6 w-6 cursor-pointer rounded border-0 bg-transparent p-0" aria-label="Выбрать цвет" />} />
              <div className="mt-1.5 h-[26px] rounded-lg" style={{ background: form.color }} />
            </div>
            <div>
              <Input label="Токен Telegram бота" placeholder="123456789:AA..." {...field('telegramToken')} />
              <TelegramCheck token={form.telegramToken} />
            </div>
          </div>
        </Card>

        <Card title="Настройки почтового сервера">
          <div className="grid gap-x-3 gap-y-3.5 sm:grid-cols-2 lg:grid-cols-4">
            <Input label="SMTP Хост" placeholder="smtp.example.com" {...field('smtpHost')} />
            <Input label="SMTP Порт" inputMode="numeric" placeholder="465" {...field('smtpPort')} />
            <Input label="IMAP Хост" placeholder="imap.example.com" {...field('imapHost')} />
            <Input label="IMAP Порт" inputMode="numeric" placeholder="993" {...field('imapPort')} />
            <Input label="Имя пользователя" autoComplete="off" {...field('mailUser')} />
            <Input
              label="Пароль"
              type={showPass ? 'text' : 'password'}
              autoComplete="new-password"
              {...field('mailPassword')}
              right={<button type="button" onClick={() => setShowPass((v) => !v)} className="text-primary" aria-label={showPass ? "Скрыть пароль" : "Показать пароль"}>{showPass ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}</button>}
            />
            <Input label="Имя отправителя" {...field('mailSender')} />
          </div>
        </Card>

        <Card title="Настройка меню">
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-5 xl:grid-cols-10">
            {MENU.map(({ key, label, icon: Icon }) => (
              <div key={key} className="flex flex-col items-center gap-2 rounded-lg bg-page px-2 py-3">
                <Toggle label={label} checked={form.menu?.[key] !== false} onChange={(v) => setForm((f) => ({ ...f, menu: { ...f.menu, [key]: v } }))} />
                <span className="flex items-center gap-1.5 text-[13px]"><Icon className="h-4 w-4" strokeWidth={1.6} /> {label}</span>
              </div>
            ))}
          </div>
          <p className="mt-3 text-[13px] text-muted">Выключенные пункты пропадут из бокового меню после сохранения.</p>
        </Card>
      </div>
    </>
  )
}
