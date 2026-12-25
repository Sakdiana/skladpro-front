import { useQuery } from '@tanstack/react-query'
import { Plus, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { clientsApi, companiesApi, servicesApi } from '@/api'
import { keys, useApiMutation, useLookup } from '@/hooks/queries'
import { Button } from '@/components/ui/Button'
import { Input, Select } from '@/components/ui/Field'
import { BackButton, Card, PageHeader, PageLoader } from '@/components/ui/Page'
import { PasswordInput } from '@/pages/account/Profile'
import { cn } from '@/lib/utils'

const COUNTRIES = ['Россия', 'Казахстан', 'Узбекистан', 'Кыргызстан', 'Беларусь', 'Таджикистан']
const ORG_TYPES = ['ИП', 'ООО', 'АО', 'Самозанятый']
const SCHEMES = ['FBS', 'FBO', 'DBS']

const empty = {
  country: '', inn: '', orgType: '', name: '', email: '', address: '', phone: '', password: '',
  director: { firstName: '', lastName: '', middleName: '' },
  schemes: [], markup: '', companyId: '', storageService: '',
  hasBank: true, bankName: '', bankLocation: '', bik: '', ogrnip: '', account: '', corrAccount: '',
}

export default function ClientForm() {
  const { id } = useParams()
  const isEdit = !!id
  const navigate = useNavigate()
  const [form, setForm] = useState(empty)
  const [errors, setErrors] = useState({})
  const { data, isLoading } = useQuery({ queryKey: [...keys.clients, 'item', id], queryFn: () => clientsApi.get(id), enabled: isEdit })
  const { data: companies } = useLookup('companies', () => companiesApi.list({ limit: 100 }))
  const { data: services } = useLookup('services', () => servicesApi.list({ limit: 100 }))

  useEffect(() => { if (data) setForm({ ...empty, ...data, password: '' }) }, [data])

  const save = useApiMutation((f) => (isEdit ? clientsApi.update(id, f) : clientsApi.create(f)), {
    invalidate: [keys.clients],
    success: isEdit ? 'Клиент сохранён' : 'Клиент создан',
    onSuccess: (c) => navigate(`/clients/${c.id}`),
    onError: (e) => setErrors(e.errors || {}),
  })

  if (isEdit && isLoading) return <PageLoader />

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e?.target ? e.target.value : e }))
  const setDir = (k) => (e) => setForm((f) => ({ ...f, director: { ...f.director, [k]: e.target.value } }))
  const field = (k) => ({ name: k, value: form[k] ?? '', onChange: set(k), error: errors[k] })
  const dirField = (k) => ({ value: form.director[k], onChange: setDir(k), error: errors[`director.${k}`] })
  const digits = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value.replace(/\D/g, '') }))

  const validate = () => {
    const e = {}
    const req = { country: 'Выберите страну', orgType: 'Выберите тип', name: 'Введите наименование', address: 'Введите адрес' }
    for (const [k, m] of Object.entries(req)) if (!String(form[k]).trim()) e[k] = m
    if (!/^\S+@\S+\.\S+$/.test(form.email)) e.email = 'Некорректная почта'
    if (!/^\d{10,15}$/.test(form.phone)) e.phone = '10–15 цифр'
    if (!isEdit && form.password.length < 6) e.password = 'Минимум 6 символов'
    for (const k of ['firstName', 'lastName', 'middleName']) if (!form.director[k].trim()) e[`director.${k}`] = 'Обязательное поле'
    if (!form.storageService) e.storageService = 'Выберите услугу'
    if (form.hasBank) {
      if (!/^\d{9}$/.test(form.bik)) e.bik = 'БИК — 9 цифр'
      if (!/^\d{13,15}$/.test(form.ogrnip)) e.ogrnip = '13–15 цифр'
      if (!/^\d{20}$/.test(form.account)) e.account = '20 цифр'
      if (!/^\d{20}$/.test(form.corrAccount)) e.corrAccount = '20 цифр'
    }
    return e
  }

  const submit = () => {
    const e = validate()
    setErrors(e)
    if (Object.keys(e).length) return window.scrollTo({ top: 0, behavior: 'smooth' })
    save.mutate(form)
  }

  const toggleScheme = (s) => set('schemes')(form.schemes.includes(s) ? form.schemes.filter((x) => x !== s) : [...form.schemes, s])

  return (
    <>
      <PageHeader title={isEdit ? 'Редактировать клиента' : 'Добавить'}>
        <BackButton to="/clients" />
        <Button onClick={submit} loading={save.isPending} className="min-w-[110px]">Сохранить</Button>
      </PageHeader>

      <div className="space-y-4">
        <Card title="Данные компании" action={
          <label className="flex items-center gap-2 text-[13px]">
            <input type="checkbox" className="h-4 w-4 accent-primary" checked={form.hasBank} onChange={(e) => set('hasBank')(e.target.checked)} /> Банковские реквизиты
          </label>
        }>
          <div className="grid gap-3 md:grid-cols-3">
            <Select label="Страна" required placeholder="Выбрать" options={COUNTRIES} {...field('country')} />
            <Input label="ИНН" inputMode="numeric" {...field('inn')} onChange={digits('inn')} />
            <Select label="Тип организации" required placeholder="Выбрать" options={ORG_TYPES} {...field('orgType')} />
            <Input label="Наименование" required {...field('name')} />
            <Input label="Эл. почта" required type="email" {...field('email')} />
            <Input label="Адрес" required {...field('address')} />
          </div>
        </Card>

        <div className="grid gap-4 lg:grid-cols-2">
          <Card title="Данные для авторизации">
            <div className="grid gap-3 sm:grid-cols-2">
              <Input label="Номер телефона" required inputMode="numeric" {...field('phone')} onChange={digits('phone')} />
              <PasswordInput label="Пароль" required={!isEdit} placeholder={isEdit ? 'Меняется через «Сменить пароль»' : ''} disabled={isEdit} {...field('password')} />
            </div>
          </Card>
          <Card title="Директор">
            <div className="grid gap-3 sm:grid-cols-3">
              <Input label="Имя" required {...dirField('firstName')} />
              <Input label="Фамилия" required {...dirField('lastName')} />
              <Input label="Отчество" required {...dirField('middleName')} />
            </div>
          </Card>
          <Card title="Схема работы">
            <div className="flex flex-wrap gap-2">
              {SCHEMES.map((s) => {
                const on = form.schemes.includes(s)
                return (
                  <button key={s} type="button" onClick={() => toggleScheme(s)} className={cn('flex h-9 items-center gap-2 rounded-lg border px-3 text-xs', on ? 'border-transparent bg-primary-soft text-primary' : 'border-line bg-white')}>
                    {s} {on ? <X className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5 text-primary" />}
                  </button>
                )
              })}
            </div>
          </Card>
          <Card title="Данные для выставления счёта">
            <div className="grid gap-3 sm:grid-cols-3">
              <Input label="Процент надбавки" inputMode="decimal" {...field('markup')} />
              <Select label="Компания" placeholder="Выбрать" options={(companies?.items || []).map((c) => ({ value: c.id, label: c.name }))} {...field('companyId')} />
              <Select label="Стоимость услуги хранения" required placeholder="Выбрать" options={(services?.items || []).map((s) => ({ value: s.id, label: `${s.name} — ${s.price} ₽` }))} {...field('storageService')} />
            </div>
          </Card>
        </div>

        {form.hasBank && (
          <Card title="Банковские реквизиты">
            <div className="grid gap-3 md:grid-cols-3">
              <Input label="Наименование банка" {...field('bankName')} />
              <Input label="Расположение банка" {...field('bankLocation')} />
              <Input label="БИК банка" required maxLength={9} {...field('bik')} onChange={digits('bik')} />
              <Input label="ОГРНИП" required maxLength={15} {...field('ogrnip')} onChange={digits('ogrnip')} />
              <Input label="Расчётный счёт" required maxLength={20} {...field('account')} onChange={digits('account')} />
              <Input label="Корреспондентский счет" required maxLength={20} {...field('corrAccount')} onChange={digits('corrAccount')} />
            </div>
          </Card>
        )}
      </div>
    </>
  )
}
