import { useQuery } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import { requestsApi } from '@/api'
import { keys, useApiMutation } from '@/hooks/queries'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Field'
import { Modal, ModalActions } from '@/components/ui/Modal'
import { BackButton, Card, PageHeader, PageLoader } from '@/components/ui/Page'

// Склады маркетплейсов (WB, OZON) скрыты: маркетплейсы убраны из системы, записи в базе сохранены
const HIDDEN = ['wb', 'ozon']

function CheckItem({ label, checked, onChange }) {
  return (
    <label className="flex cursor-pointer items-center gap-2 py-0.5 text-[13px]">
      <input type="checkbox" className="h-4 w-4 accent-primary" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      {label}
    </label>
  )
}

export default function RequestWarehouses() {
  const { data, isLoading } = useQuery({ queryKey: keys.requestWarehouses, queryFn: requestsApi.warehouses })
  const [checked, setChecked] = useState(new Set())
  const [creating, setCreating] = useState(false)
  const [form, setForm] = useState({ name: '' })
  const [errors, setErrors] = useState({})

  useEffect(() => { if (data) setChecked(new Set(data.filter((w) => w.checked).map((w) => w.id))) }, [data])

  const save = useApiMutation(() => requestsApi.saveWarehouses([...checked]), { invalidate: [keys.requestWarehouses], success: 'Склады сохранены' })
  const create = useApiMutation(requestsApi.createWarehouse, { invalidate: [keys.requestWarehouses], success: 'Склад добавлен', onSuccess: () => setCreating(false) })

  if (isLoading || !data) return <PageLoader />
  const toggle = (id) => (on) => setChecked((s) => { const n = new Set(s); on ? n.add(id) : n.delete(id); return n })
  const list = data.filter((w) => !HIDDEN.includes(w.marketplace))
  const selectAll = (on) => setChecked((s) => { const n = new Set(s); list.forEach((w) => (on ? n.add(w.id) : n.delete(w.id))); return n })

  const submit = (e) => {
    e.preventDefault()
    const errs = {}
    if (!form.name.trim()) errs.name = 'Введите название'
    setErrors(errs)
    if (!Object.keys(errs).length) create.mutate(form)
  }

  return (
    <>
      <PageHeader title="Склады">
        <BackButton to="/requests" />
        <Button variant="green" loading={save.isPending} onClick={() => save.mutate()}>Сохранить</Button>
        <Button onClick={() => { setForm({ name: '' }); setErrors({}); setCreating(true) }}>Создать</Button>
      </PageHeader>
      <Card title="Склады для заявок" action={
        <div className="flex gap-3 text-[13px] font-semibold text-primary">
          <button onClick={() => selectAll(true)}>Выбрать все</button>
          <button onClick={() => selectAll(false)}>Снять все</button>
        </div>
      }>
        {list.length ? (
          <div className="grid grid-cols-1 gap-x-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
            {list.map((w) => <CheckItem key={w.id} label={w.name} checked={checked.has(w.id)} onChange={toggle(w.id)} />)}
          </div>
        ) : (
          <p className="text-[14px] text-muted">Складов пока нет. Нажмите «Создать», чтобы добавить.</p>
        )}
      </Card>

      <Modal open={creating} onClose={() => setCreating(false)} title="Создать">
        <form onSubmit={submit} noValidate className="space-y-3">
          <Input label="Название" required autoFocus value={form.name} error={errors.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} />
          <ModalActions onCancel={() => setCreating(false)} loading={create.isPending} submitText="Создать" />
        </form>
      </Modal>
    </>
  )
}
