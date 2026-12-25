import { useQuery } from '@tanstack/react-query'
import { ChevronDown, ChevronUp, Shirt, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { boxesApi } from '@/api'
import { keys, useApiMutation } from '@/hooks/queries'
import { Button } from '@/components/ui/Button'
import { BackButton, Card, PageHeader, PageLoader } from '@/components/ui/Page'
import { useToast } from '@/components/ui/Toast'

function QtyInput({ value, onChange }) {
  return (
    <div className="flex h-9 w-[70px] items-center rounded-lg border border-line bg-white pl-2.5 pr-1">
      <input
        value={value}
        inputMode="numeric"
        onChange={(e) => onChange(Number(e.target.value.replace(/\D/g, '')) || 0)}
        className="w-full bg-transparent text-xs outline-none"
        aria-label="Количество"
      />
      <div className="flex flex-col">
        <button type="button" onClick={() => onChange(value + 1)} aria-label="Больше"><ChevronUp className="h-3 w-3" /></button>
        <button type="button" onClick={() => onChange(Math.max(0, value - 1))} aria-label="Меньше"><ChevronDown className="h-3 w-3" /></button>
      </div>
    </div>
  )
}

export default function BoxDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const toast = useToast()
  const { data: box, isLoading, isError } = useQuery({ queryKey: [...keys.boxes, 'item', id], queryFn: () => boxesApi.get(id) })
  const [items, setItems] = useState([])
  const [barcode, setBarcode] = useState('')

  useEffect(() => { if (box) setItems(box.items) }, [box])

  const lookup = useApiMutation(boxesApi.findProduct, {
    onSuccess: (product) => {
      setItems((list) => {
        const i = list.findIndex((x) => x.barcode === product.barcode)
        if (i >= 0) return list.map((x, j) => (j === i ? { ...x, qty: x.qty + 1 } : x))
        return [...list, { ...product, qty: 1, image: null }]
      })
      setBarcode('')
    },
  })

  const close = useApiMutation(() => boxesApi.save(id, items.filter((x) => x.qty > 0), true), {
    invalidate: [keys.boxes],
    success: 'Коробка закрыта',
    onSuccess: () => navigate('/settings/boxes'),
  })

  const onScan = (e) => {
    e.preventDefault()
    const code = barcode.trim()
    if (!code) return toast.error('Отсканируйте или введите баркод')
    lookup.mutate(code)
  }

  if (isLoading) return <PageLoader />
  if (isError || !box) {
    return (
      <>
        <PageHeader title="Коробка не найдена"><BackButton to="/settings/boxes" /></PageHeader>
      </>
    )
  }

  const total = items.reduce((s, x) => s + Number(x.qty || 0), 0)
  return (
    <>
      <PageHeader title={`Коробка - ${box.number}`}>
        <BackButton to="/settings/boxes" />
      </PageHeader>
      <Card>
        <form onSubmit={onScan}>
          <input
            autoFocus
            value={barcode}
            onChange={(e) => setBarcode(e.target.value)}
            placeholder="Баркод (Enter — добавить). Демо: 2038590377743"
            disabled={lookup.isPending}
            className="h-10 w-full rounded-lg border border-line px-3 text-xs outline-none placeholder:text-muted/70 focus:border-primary"
          />
        </form>
        <p className="mt-4 text-xs">Кол. товаров: <span className="text-primary">{total}</span></p>

        <div className="mt-3 space-y-2">
          {items.length === 0 && <div className="rounded-lg border border-line py-6 text-center text-xs text-muted">Коробка пустая — отсканируйте товар</div>}
          {items.map((it, i) => (
            <div key={it.barcode} className="grid grid-cols-[36px_1fr_auto] items-center gap-3 rounded-lg border border-line px-3 py-2 text-xs md:grid-cols-[36px_1.4fr_1fr_1fr_0.6fr_auto_32px]">
              <span className="flex h-8 w-8 items-center justify-center rounded bg-page">
                {it.image ? <img src={it.image} alt="" className="h-full w-full object-cover" /> : <Shirt className="h-4 w-4" />}
              </span>
              <span className="font-medium">{it.name}</span>
              <span className="hidden md:block">{it.color}</span>
              <span className="hidden md:block">{it.barcode}</span>
              <span className="hidden md:block">{it.size}</span>
              <div className="col-start-3 row-start-1 flex items-center gap-2 md:col-start-auto md:row-start-auto">
                <QtyInput value={it.qty} onChange={(q) => setItems((l) => l.map((x, j) => (j === i ? { ...x, qty: q } : x)))} />
                <button type="button" onClick={() => setItems((l) => l.filter((_, j) => j !== i))} className="text-danger md:hidden" aria-label="Убрать"><X className="h-4 w-4" /></button>
              </div>
              <button type="button" onClick={() => setItems((l) => l.filter((_, j) => j !== i))} className="hidden justify-self-end text-danger md:block" aria-label="Убрать"><X className="h-4 w-4" /></button>
              <span className="col-span-3 text-[13px] text-muted md:hidden">{it.color} · {it.barcode} · {it.size}</span>
            </div>
          ))}
        </div>

        <div className="mt-4 flex gap-2.5">
          <Button variant="soft" className="min-w-[88px]" onClick={() => navigate('/settings/boxes')}>Отменить</Button>
          <Button loading={close.isPending} onClick={() => close.mutate()}>Закрыть коробку</Button>
        </div>
      </Card>
    </>
  )
}
