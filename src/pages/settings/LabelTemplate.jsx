import { useQuery } from '@tanstack/react-query'
import { ChevronDown, Plus, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { labelApi } from '@/api'
import { keys, useApiMutation } from '@/hooks/queries'
import { Barcode } from '@/components/ui/Barcode'
import { Button } from '@/components/ui/Button'
import { Input, Label } from '@/components/ui/Field'
import { BackButton, Card, PageHeader, PageLoader } from '@/components/ui/Page'
import { cn } from '@/lib/utils'

const OPTIONS = ['Наименование', 'Цвет', 'Бренд', 'Артикул', 'Размер', 'ИП', 'Состав', 'Страна производства', 'Дата изготовления', 'Баркод']

function MultiSelect({ value, onChange }) {
  const [open, setOpen] = useState(false)
  const ref = useRef(null)
  useEffect(() => {
    const h = (e) => ref.current && !ref.current.contains(e.target) && setOpen(false)
    document.addEventListener('mousedown', h)
    return () => document.removeEventListener('mousedown', h)
  }, [])
  const toggle = (o) => onChange(value.includes(o) ? value.filter((x) => x !== o) : [...value, o])
  return (
    <div ref={ref} className="relative">
      <div onClick={() => setOpen((v) => !v)} className="flex min-h-10 cursor-pointer flex-wrap items-center gap-1.5 rounded-lg border border-line bg-white py-1.5 pl-2 pr-9">
        {value.length === 0 && <span className="px-1 text-xs text-muted">Выберите характеристики</span>}
        {value.map((v) => (
          <span key={v} className="flex items-center gap-1 rounded-md bg-primary-soft px-2 py-1 text-[12px] font-semibold text-primary">
            {v}
            <button type="button" onClick={(e) => { e.stopPropagation(); toggle(v) }} aria-label={`Убрать ${v}`}><X className="h-3 w-3 text-ink" /></button>
          </span>
        ))}
        <ChevronDown className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2" />
      </div>
      {open && (
        <div className="absolute z-20 mt-1 max-h-64 w-full overflow-auto rounded-lg bg-white p-1 shadow-xl ring-1 ring-line">
          {OPTIONS.map((o) => (
            <button type="button" key={o} onClick={() => toggle(o)} className={cn('flex w-full items-center justify-between rounded-md px-3 py-2 text-left text-xs hover:bg-page', value.includes(o) && 'font-semibold text-primary')}>
              {o} {value.includes(o) && '✓'}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

export default function LabelTemplate() {
  const { data, isLoading } = useQuery({ queryKey: keys.label, queryFn: labelApi.get })
  const [form, setForm] = useState(null)
  const [custom, setCustom] = useState({ name: '', value: '' })
  const [errors, setErrors] = useState({})

  useEffect(() => { if (data) setForm(data) }, [data])

  const save = useApiMutation(labelApi.update, { invalidate: [keys.label], success: 'Шаблон сохранён' })

  if (isLoading || !form) return <PageLoader />

  const set = (patch) => setForm((f) => ({ ...f, ...patch }))
  const addCustom = () => {
    if (!custom.name.trim()) return setErrors({ custom: 'Введите название поля' })
    setErrors({})
    set({ custom: [...form.custom, { name: custom.name.trim(), value: custom.value.trim() }] })
    setCustom({ name: '', value: '' })
  }
  const submit = () => {
    const errs = {}
    if (!(Number(form.width) > 0)) errs.width = 'Больше 0'
    if (!(Number(form.height) > 0)) errs.height = 'Больше 0'
    setErrors(errs)
    if (!Object.keys(errs).length) save.mutate(form)
  }

  const ratio = Math.min(2.5, Math.max(0.5, Number(form.width) / Number(form.height) || 1.45))

  return (
    <>
      <PageHeader title="Шаблон по умолчанию">
        <BackButton to="/settings" />
        <Button onClick={submit} loading={save.isPending} className="min-w-[110px]">Сохранить</Button>
      </PageHeader>

      <Card className="mb-4">
        <div className="grid items-end gap-3 md:grid-cols-[1fr_auto_1fr]">
          <Input label="Ширина этикетки" type="number" min={1} value={form.width} onChange={(e) => set({ width: e.target.value })} error={errors.width} />
          <span className="hidden pb-3 text-xs md:block">x</span>
          <Input label="Высота этикетки" type="number" min={1} value={form.height} onChange={(e) => set({ height: e.target.value })} error={errors.height} />
        </div>
        <div className="mt-3">
          <Label>Характеристики</Label>
          <MultiSelect value={form.fields} onChange={(fields) => set({ fields })} />
        </div>
      </Card>

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <ul className="space-y-2.5 text-xs">
            {form.fields.map((f) => (
              <li key={f} className="flex items-center justify-between">
                {f}
                <button onClick={() => set({ fields: form.fields.filter((x) => x !== f) })} className="text-danger" aria-label={`Убрать ${f}`}><X className="h-4 w-4" /></button>
              </li>
            ))}
            {form.custom.map((c, i) => (
              <li key={i} className="flex items-center justify-between">
                <span>{c.name}{c.value && <span className="text-muted">: {c.value}</span>}</span>
                <button onClick={() => set({ custom: form.custom.filter((_, j) => j !== i) })} className="text-danger" aria-label={`Убрать ${c.name}`}><X className="h-4 w-4" /></button>
              </li>
            ))}
          </ul>
          <div className="mt-4 grid grid-cols-[1fr_1fr_auto] items-start gap-3">
            <Input placeholder="Поле" value={custom.name} onChange={(e) => setCustom((c) => ({ ...c, name: e.target.value }))} error={errors.custom} />
            <Input placeholder="Значение" value={custom.value} onChange={(e) => setCustom((c) => ({ ...c, value: e.target.value }))} onKeyDown={(e) => e.key === 'Enter' && addCustom()} />
            <Button size="icon" onClick={addCustom} aria-label="Добавить поле"><Plus className="h-4 w-4" /></Button>
          </div>
        </Card>

        <Card>
          <p className="mb-2 text-[13px] text-muted">Предпросмотр · {form.width}×{form.height} мм</p>
          <div className="mx-auto w-full max-w-[320px] rounded-lg border border-dashed border-line p-3" style={{ aspectRatio: ratio }}>
            <div className="flex h-full flex-col overflow-hidden">
              <h3 className="mb-1.5 text-[17px] font-bold">Название продукта</h3>
              <div className="space-y-0.5 text-[13px]">
                {form.fields.filter((f) => f !== 'Баркод').map((f) => <div key={f}>{f}</div>)}
                {form.custom.map((c, i) => <div key={i}>{c.name}{c.value && `: ${c.value}`}</div>)}
              </div>
              <div className="mt-auto pt-2"><Barcode value="9780750310512" format="EAN13" height={26} width={1.1} fontSize={9} /></div>
            </div>
          </div>
        </Card>
      </div>
    </>
  )
}
