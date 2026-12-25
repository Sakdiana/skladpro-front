import { useQuery } from '@tanstack/react-query'
import { X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { requestTypesApi } from '@/api'
import { keys, useApiMutation } from '@/hooks/queries'
import { Button } from '@/components/ui/Button'
import { Label, Select } from '@/components/ui/Field'
import { BackButton, Card, PageHeader, PageLoader } from '@/components/ui/Page'
import { Toggle } from '@/components/ui/Toggle'
import { cn } from '@/lib/utils'

const MARKETS = ['Wildberries', 'Ozon', 'Яндекс Маркет', 'Uzum']

export default function RequestTypeForm() {
  const { id } = useParams()
  const { data: type, isLoading } = useQuery({ queryKey: [...keys.requestTypes, 'item', id], queryFn: () => requestTypesApi.get(id) })
  const [fields, setFields] = useState([])
  useEffect(() => { if (type) setFields(type.fields) }, [type])
  const save = useApiMutation(() => requestTypesApi.saveFields(id, fields), { invalidate: [keys.requestTypes], success: 'Форма сохранена' })

  if (isLoading || !type) return <PageLoader />
  const upd = (i, patch) => setFields((l) => l.map((f, j) => (j === i ? { ...f, ...patch } : f)))

  return (
    <>
      <PageHeader title={`${type.name} - Форма`}>
        <BackButton to="/requests/types" />
        <Button onClick={() => save.mutate()} loading={save.isPending} className="min-w-[110px]">Сохранить</Button>
      </PageHeader>
      <Card title="Поля формы">
        <p className="-mt-1 mb-3 text-[13px] text-muted">Включено полей: {fields.filter((f) => f.enabled).length} из {fields.length}</p>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {fields.map((f, i) => (
            <div key={f.key} className={cn('flex flex-col rounded-lg bg-page p-3', f.enabled && 'ring-1 ring-primary')}>
              <div className="mb-2 flex items-start justify-between gap-2">
                <span className="text-[13px] font-semibold">{f.label}</span>
                <Toggle label={f.label} checked={f.enabled} onChange={(v) => upd(i, { enabled: v })} />
              </div>
              <div className="mb-2 space-y-1 text-[12px]">
                {[['required', 'Обязательное поле'], ['filter', 'Фильтр'], ...(f.label === 'Поставка на МП' ? [['crossDock', 'Cross-dock поставка']] : [])].map(([k, l]) => (
                  <label key={k} className="flex items-center gap-1.5">
                    <input type="checkbox" className="h-3.5 w-3.5 accent-primary" checked={!!f[k]} onChange={(e) => upd(i, { [k]: e.target.checked })} /> {l}
                  </label>
                ))}
              </div>
              <div className="mt-auto">
                <Label>Маркетплейс</Label>
                <Select
                  value=""
                  placeholder="Выбрать"
                  onChange={(e) => e.target.value && upd(i, { marketplaces: [...f.marketplaces, e.target.value] })}
                  options={MARKETS.filter((m) => !f.marketplaces.includes(m))}
                />
                {f.marketplaces.length > 0 && (
                  <div className="mt-1.5 flex flex-wrap gap-1">
                    {f.marketplaces.map((m) => (
                      <span key={m} className="flex items-center gap-1 rounded bg-primary-soft px-1.5 py-0.5 text-[12px] text-primary">
                        {m}<button onClick={() => upd(i, { marketplaces: f.marketplaces.filter((x) => x !== m) })} aria-label="Убрать"><X className="h-3 w-3" /></button>
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      </Card>
    </>
  )
}
