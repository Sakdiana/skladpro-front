import { useQuery } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { companiesApi } from '@/api'
import { keys, useApiMutation } from '@/hooks/queries'
import { Button } from '@/components/ui/Button'
import { Input, Select, Textarea } from '@/components/ui/Field'
import { ImageUpload } from '@/components/ui/ImageUpload'
import { BackButton, Card, PageHeader, PageLoader } from '@/components/ui/Page'

const COUNTRIES = ['Россия', 'Казахстан', 'Узбекистан', 'Кыргызстан', 'Беларусь', 'Таджикистан']
const CURRENCIES = ['RUB', 'KZT', 'UZS', 'KGS', 'BYN', 'TJS', 'USD']
const ORG_TYPES = ['ИП', 'ООО', 'АО', 'Самозанятый']

const empty = {
  country: '', inn: '', currency: '', orgType: '', name: '', address: '', facsimile: null, signature: null,
  bankName: '', bankLocation: '', bik: '', cardNumber: '', account: '', corrAccount: '', kpp: '',
  invoiceStart: '', actStart: '', telegramMessage: '', main: false,
}

function validate(f) {
  const e = {}
  if (!f.country) e.country = 'Выберите страну'
  if (!f.currency) e.currency = 'Выберите валюту'
  if (!f.orgType) e.orgType = 'Выберите тип'
  if (!f.name.trim()) e.name = 'Введите наименование'
  if (f.inn && !/^\d{10,14}$/.test(f.inn)) e.inn = 'ИНН — от 10 до 14 цифр'
  if (f.bik && !/^\d{9}$/.test(f.bik)) e.bik = 'БИК — 9 цифр'
  if (f.account && !/^\d{20}$/.test(f.account)) e.account = 'Расчётный счёт — 20 цифр'
  if (f.corrAccount && !/^\d{20}$/.test(f.corrAccount)) e.corrAccount = 'Корр. счёт — 20 цифр'
  if (f.cardNumber && !/^\d{16,19}$/.test(f.cardNumber.replace(/\s/g, ''))) e.cardNumber = 'Номер карты — 16–19 цифр'
  if (String(f.invoiceStart).trim() === '') e.invoiceStart = 'Обязательное поле'
  if (String(f.actStart).trim() === '') e.actStart = 'Обязательное поле'
  return e
}

export default function CompanyForm() {
  const { id } = useParams()
  const isEdit = !!id
  const navigate = useNavigate()
  const [form, setForm] = useState(empty)
  const [errors, setErrors] = useState({})

  const { data, isLoading } = useQuery({ queryKey: [...keys.companies, 'item', id], queryFn: () => companiesApi.get(id), enabled: isEdit })
  useEffect(() => { if (data) setForm({ ...empty, ...data }) }, [data])

  const save = useApiMutation((f) => (isEdit ? companiesApi.update(id, f) : companiesApi.create(f)), {
    invalidate: [keys.companies],
    success: isEdit ? 'Компания сохранена' : 'Компания создана',
    onSuccess: () => navigate('/settings/companies'),
    onError: (e) => setErrors(e.errors || {}),
  })

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e?.target ? e.target.value : e }))
  const digits = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value.replace(/[^\d\s]/g, '') }))
  const field = (k) => ({ name: k, value: form[k] ?? '', onChange: set(k), error: errors[k] })

  const submit = (e) => {
    e.preventDefault()
    const errs = validate(form)
    setErrors(errs)
    if (Object.keys(errs).length) return
    save.mutate(form)
  }

  if (isEdit && isLoading) return <PageLoader />
  return (
    <>
      <PageHeader title={isEdit ? 'Редактировать компанию' : 'Создать компанию'}>
        <BackButton to="/settings/companies" />
      </PageHeader>
      <Card>
        <form onSubmit={submit} noValidate>
          <div className="grid gap-x-3 gap-y-3.5 md:grid-cols-3">
            <Select label="Страна" required options={COUNTRIES} placeholder="Выбрать" {...field('country')} />
            <Input label="ИНН" inputMode="numeric" {...field('inn')} onChange={digits('inn')} />
            <Select label="Валюта" required options={CURRENCIES} placeholder="Выбрать" {...field('currency')} />
            <Select label="Тип организации" required options={ORG_TYPES} placeholder="Выбрать" {...field('orgType')} />
            <Input label="Наименование" required {...field('name')} />
            <Input label="Адрес" {...field('address')} />
            <ImageUpload label="Факсимиле" tone="purple" placeholder value={form.facsimile} onChange={set('facsimile')} />
            <ImageUpload label="Подпись" tone="green" placeholder value={form.signature} onChange={set('signature')} />
            <label className="flex items-start gap-2 pt-2 text-xs md:pt-11">
              <input type="checkbox" className="h-4 w-4 accent-primary" checked={!!form.main} onChange={(e) => set('main')(e.target.checked)} />
              Основная компания
            </label>
          </div>

          <h3 className="mb-3 mt-5 text-[17px] font-bold">Банковские реквизиты</h3>
          <div className="grid gap-x-3 gap-y-3.5 md:grid-cols-3">
            <Input label="Наименование банка" {...field('bankName')} />
            <Input label="Расположение банка" {...field('bankLocation')} />
            <Input label="БИК банка" inputMode="numeric" maxLength={9} {...field('bik')} onChange={digits('bik')} />
            <Input label="Номер банковской карты" help="Карта для оплаты клиентами по переводу. Показывается в счёте и в сообщении бота." inputMode="numeric" {...field('cardNumber')} onChange={digits('cardNumber')} />
            <Input label="Расчётный счёт" inputMode="numeric" maxLength={20} {...field('account')} onChange={digits('account')} />
            <Input label="Корреспондентский счет" inputMode="numeric" maxLength={20} {...field('corrAccount')} onChange={digits('corrAccount')} />
            <Input label="КПП" inputMode="numeric" {...field('kpp')} onChange={digits('kpp')} />
            <Input label="Номер начала счёта" required type="number" min={0} {...field('invoiceStart')} />
            <Input label="Номер начала акта" required type="number" min={0} {...field('actStart')} />
            <Textarea
              label="Сообщение клиенту в телеграм бот по оплате"
              help="Этот текст бот отправит клиенту вместе со счётом на оплату."
              className="md:col-span-3"
              {...field('telegramMessage')}
            />
          </div>

          <div className="mt-5 flex gap-2.5">
            <Button type="button" variant="soft" className="min-w-[88px]" onClick={() => navigate('/settings/companies')}>{isEdit ? 'Назад' : 'Отменить'}</Button>
            <Button type="submit" className="min-w-[94px]" loading={save.isPending}>Сохранить</Button>
          </div>
        </form>
      </Card>
    </>
  )
}
