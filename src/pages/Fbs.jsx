import { useQuery } from '@tanstack/react-query'
import { LayoutGrid, List, Package, PackageOpen, RotateCcw, Table2, Truck } from 'lucide-react'
import { useState } from 'react'
import { dashboardApi } from '@/api'
import { keys } from '@/hooks/queries'
import { PageHeader, PageLoader } from '@/components/ui/Page'
import { cn } from '@/lib/utils'
import { IconButton } from '@/components/ui/Button'
import { DataTable } from '@/components/ui/Table'

function Counters({ c }) {
  return (
    <div className="grid grid-cols-3 gap-2">
      {[['green', Package, c.new], ['orange', PackageOpen, c.assembly], ['purple', Truck, c.delivery]].map(([t, Icon, v], i) => (
        <div key={i} className={cn('flex h-8 items-center gap-2 rounded-lg px-2.5', tones[t])}>
          <Icon className="h-4 w-4" strokeWidth={1.6} /> <b className="text-[13px] text-ink">{v}</b>
        </div>
      ))}
    </div>
  )
}

const tones = {
  green: 'bg-success-soft text-success',
  orange: 'bg-warning-soft text-warning',
  purple: 'bg-primary-soft text-primary',
}

export default function Fbs() {
  const { data, isLoading, refetch } = useQuery({ queryKey: keys.dashboard, queryFn: dashboardApi.get })
  const [market, setMarket] = useState('wb')
  const [view, setView] = useState('grid')

  if (isLoading || !data) return <PageLoader />
  const { totals, clients } = data.fbs

  return (
    <>
      <PageHeader title="Клиенты FBS">
        <div className="flex rounded-lg bg-white p-0.5">
          {[['wb', 'Wildberries'], ['ozon', 'OZON']].map(([k, l]) => (
            <button key={k} onClick={() => setMarket(k)} className={cn('h-9 min-w-[110px] rounded-lg px-4 text-xs font-semibold', market === k ? 'bg-primary text-white' : 'text-primary')}>
              {l}
            </button>
          ))}
        </div>
        <div className="flex gap-1.5">
          {[['grid', LayoutGrid], ['list', List], ['table', Table2]].map(([k, Icon]) => (
            <button key={k} onClick={() => setView(k)} className={cn('flex h-9 w-9 items-center justify-center rounded-lg', view === k ? 'bg-ink text-white' : 'bg-white')} aria-label={k}>
              <Icon className="h-4 w-4" />
            </button>
          ))}
        </div>
      </PageHeader>

      <div className="mb-4 grid gap-3 sm:grid-cols-3">
        {[
          ['green', Package, 'Новые:', totals.new],
          ['orange', PackageOpen, 'На сборке:', totals.assembly],
          ['purple', Truck, 'В доставке:', totals.delivery],
        ].map(([t, Icon, l, v]) => (
          <div key={l} className="flex h-12 items-center gap-2 rounded-xl bg-white px-4 text-xs">
            <Icon className={cn('h-5 w-5', tones[t].split(' ')[1])} strokeWidth={1.6} /> {l} <b className="text-sm">{v}</b>
          </div>
        ))}
      </div>

      {view === 'grid' && (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-5">
          {clients.map((c) => (
            <div key={c.id} className="rounded-xl bg-white p-3">
              <div className="mb-2 flex items-start justify-between gap-2 text-[13px]">
                <span>{c.name}</span>
                <button onClick={() => refetch()} aria-label="Обновить"><RotateCcw className="h-3.5 w-3.5 shrink-0 text-primary" /></button>
              </div>
              <Counters c={c} />
            </div>
          ))}
        </div>
      )}

      {view === 'list' && (
        <div className="space-y-2">
          {clients.map((c) => (
            <div key={c.id} className="rounded-xl bg-white px-3 py-3 text-[13px]">
              <div className="flex items-center gap-2">{c.name} <button onClick={() => refetch()} aria-label="Обновить"><RotateCcw className="h-3.5 w-3.5 text-primary" /></button></div>
              <div className="mt-1 text-primary">Новые задания: {c.new}</div>
            </div>
          ))}
        </div>
      )}

      {view === 'table' && (
        <DataTable
          rows={clients}
          columns={[
            { key: 'name', title: 'Клиент', width: 'minmax(200px,1.4fr)' },
            { key: 'new', title: 'Новые задания' },
            { key: 'assembly', title: 'На сборке' },
            { key: 'delivery', title: 'В доставке' },
          ]}
          actions={() => (
            <>
              <IconButton tone="green" title="Задания"><Package className="h-4 w-4" /></IconButton>
              <IconButton tone="primary" title="Обновить" onClick={() => refetch()}><RotateCcw className="h-4 w-4" /></IconButton>
            </>
          )}
        />
      )}
    </>
  )
}
