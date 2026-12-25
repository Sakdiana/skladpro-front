import { useQuery } from '@tanstack/react-query'
import {
  Barcode as BarcodeIcon, Box, CheckSquare, ChevronLeft, ChevronRight, Eye, Pencil, Package, PackageOpen,
  Share2, ShieldAlert, Trash2, Truck, UserRound, Layers, Lock, Users,
} from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { dashboardApi } from '@/api'
import { keys } from '@/hooks/queries'
import { Card, PageHeader, PageLoader } from '@/components/ui/Page'
import { Pagination } from '@/components/ui/Table'
import { cn } from '@/lib/utils'

const More = ({ to, children = 'Смотреть все' }) => (
  <Link to={to} className="text-[13px] font-semibold text-primary hover:underline">{children}</Link>
)

/** Таблица для карточек главной: на десктопе — таблица, на мобильном — одна запись с пагинацией */
function DashTable({ columns, rows }) {
  const [page, setPage] = useState(1)
  const row = rows[page - 1]
  return (
    <>
      <div className="hidden overflow-x-auto scrollbar-thin md:block">
        <table className="w-full text-left text-[13px]">
          <thead>
            <tr className="text-muted">
              {columns.map((c) => <th key={c.key} className="whitespace-nowrap pb-2 pr-3 font-medium">{c.title}</th>)}
            </tr>
          </thead>
          <tbody>
            {rows.slice(0, 3).map((r) => (
              <tr key={r.id} className="border-t border-line/60 align-middle">
                {columns.map((c) => <td key={c.key} className="py-2.5 pr-3">{c.render ? c.render(r) : r[c.key]}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="md:hidden">
        {row && (
          <dl className="space-y-2 text-xs">
            {columns.map((c) => (
              <div key={c.key} className="grid grid-cols-[110px_1fr] items-center gap-2">
                <dt className="text-muted">{c.title}</dt>
                <dd>{c.render ? c.render(row) : row[c.key]}</dd>
              </div>
            ))}
          </dl>
        )}
        <Pagination page={page} pages={rows.length} onChange={setPage} />
      </div>
    </>
  )
}

const Pill = ({ tone, children }) => (
  <span className={cn('inline-flex h-5 items-center rounded-md px-2 text-[12px] font-semibold text-white', tone)}>{children}</span>
)

function Stat({ tone, icon: Icon, label, value, compact }) {
  const tones = {
    green: 'bg-success-soft text-success',
    orange: 'bg-warning-soft text-warning',
    purple: 'bg-primary-soft text-primary',
  }
  return (
    <div className={cn('flex items-center gap-2 rounded-lg', tones[tone], compact ? 'h-8 px-2.5' : 'h-14 px-4')}>
      <Icon className={compact ? 'h-4 w-4' : 'h-5 w-5'} strokeWidth={1.6} />
      {label && <span className="text-xs text-ink">{label}</span>}
      <span className={cn('font-bold text-ink', compact ? 'text-[13px]' : 'text-base')}>{value}</span>
    </div>
  )
}

function Week({ events }) {
  const [offset, setOffset] = useState(0)
  const days = useMemo(() => {
    const now = new Date()
    const monday = new Date(now)
    monday.setDate(now.getDate() - ((now.getDay() + 6) % 7) + offset * 7)
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(monday)
      d.setDate(monday.getDate() + i)
      return d
    })
  }, [offset])
  const fmt = (d, o) => d.toLocaleDateString('ru-RU', o)
  const today = new Date().toDateString()
  return (
    <>
      <div className="mb-2 flex items-center justify-between text-[13px]">
        <span>{fmt(days[0], { day: 'numeric' })} – {fmt(days[6], { day: 'numeric', month: 'short', year: 'numeric' })}</span>
        <span className="flex gap-1">
          <button onClick={() => setOffset((o) => o - 1)} aria-label="Предыдущая неделя"><ChevronLeft className="h-4 w-4" /></button>
          <button onClick={() => setOffset((o) => o + 1)} aria-label="Следующая неделя"><ChevronRight className="h-4 w-4" /></button>
        </span>
      </div>
      <div className="grid grid-cols-7 overflow-hidden rounded-lg border border-line text-[12px]">
        {days.map((d, i) => {
          const ev = offset === 0 ? events.filter((e) => e.dayOffset === i) : []
          return (
            <div key={i} className={cn('flex min-h-[84px] flex-col border-l border-line first:border-l-0', d.toDateString() === today && 'bg-primary-soft/60')}>
              <div className="border-b border-line py-1 text-center font-semibold">{fmt(d, { weekday: 'short' })} {d.getDate()}</div>
              {ev.map((e) => (
                <div key={e.id} className="m-1 flex flex-col items-center rounded bg-warning-soft p-1 text-center leading-tight">
                  <Package className="mb-0.5 h-3.5 w-3.5 text-warning" />
                  <span className="font-semibold">{e.title}</span>
                  <span className="text-muted">{e.subtitle}</span>
                </div>
              ))}
            </div>
          )
        })}
      </div>
    </>
  )
}

export default function Dashboard() {
  const { data, isLoading } = useQuery({ queryKey: keys.dashboard, queryFn: dashboardApi.get })
  if (isLoading || !data) return <PageLoader />

  const ok = <CheckSquare className="h-4 w-4 fill-success text-white" />
  const warn = <ShieldAlert className="h-4 w-4 fill-warning text-white" />

  return (
    <>
      <PageHeader title="Главная" />
      <div className="grid gap-4 xl:grid-cols-2">
        <Card title="Склад" action={<More to="/warehouse" />}>
          <DashTable
            rows={data.stock}
            columns={[
              { key: 'photo', title: 'Фото', render: () => <span className="flex h-7 w-7 items-center justify-center rounded bg-page"><UserRound className="h-4 w-4" /></span> },
              { key: 'barcode', title: 'Баркод' },
              { key: 'article', title: 'Артикул' },
              { key: 'client', title: 'Клиент', render: (r) => <span className="block max-w-[90px]">{r.client}</span> },
              { key: 'cell', title: 'Ячейка', render: (r) => (r.cell === '-' ? '-' : <Pill tone="bg-[#f5c542]">{r.cell}</Pill>) },
              { key: 'status', title: 'Статус', render: (r) => <Pill tone={r.status === 'Отбытие' ? 'bg-warning' : 'bg-success'}>{r.status}</Pill> },
              { key: 'box', title: 'Короб.', render: (r) => <span className="text-primary">{r.box}</span> },
              { key: 'resource', title: 'Ресурс', render: (r) => <span className="text-primary">{r.resource}</span> },
              { key: 'qty', title: 'Кол.' },
              { key: 'time', title: 'Время' },
            ]}
          />
        </Card>

        <Card title="Клиенты" action={<More to="/clients" />}>
          <DashTable
            rows={data.clients}
            columns={[
              { key: 'name', title: 'Наименование' },
              { key: 'phone', title: 'Номер телефона' },
              { key: 'int', title: 'Интеграции', render: (r) => (
                <div className="space-y-1">
                  <div className="flex items-center gap-2">Wildberries: {r.wb ? ok : warn}</div>
                  <div className="flex items-center gap-2">Ozon: {r.ozon === true ? ok : warn}</div>
                </div>
              ) },
              { key: 'partners', title: 'Партнеры', render: () => (
                <div className="flex flex-wrap gap-1.5 text-warning">
                  <UserRound className="h-3.5 w-3.5" /><Lock className="h-3.5 w-3.5" /><Box className="h-3.5 w-3.5" />
                  <Layers className="h-3.5 w-3.5 text-success" /><Share2 className="h-3.5 w-3.5 text-primary" />
                  <Eye className="h-3.5 w-3.5 text-primary" /><Pencil className="h-3.5 w-3.5 text-primary" /><Trash2 className="h-3.5 w-3.5 text-ink" />
                </div>
              ) },
            ]}
          />
        </Card>

        <Card title="FBS Клиенты" action={<More to="/fbs" />}>
          <div className="grid grid-cols-3 gap-2 md:gap-3">
            <Stat tone="green" icon={Package} label="Новые:" value={data.fbs.totals.new} />
            <Stat tone="orange" icon={PackageOpen} label="На сборке:" value={data.fbs.totals.assembly} />
            <Stat tone="purple" icon={Truck} label="В доставке:" value={data.fbs.totals.delivery} />
          </div>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            {data.fbs.clients.slice(0, 2).map((c) => (
              <div key={c.id}>
                <p className="mb-2 text-[13px]">{c.name}</p>
                <div className="grid grid-cols-3 gap-2">
                  <Stat compact tone="green" icon={Package} value={c.new} />
                  <Stat compact tone="orange" icon={PackageOpen} value={c.assembly} />
                  <Stat compact tone="purple" icon={Truck} value={c.delivery} />
                </div>
              </div>
            ))}
          </div>
        </Card>

        <Card title="Центр заявок" action={<More to="/requests" />}>
          <DashTable
            rows={data.requests}
            columns={[
              { key: 'number', title: 'Номер поставки', render: (r) => <span className="text-primary">{r.number}</span> },
              { key: 'date', title: 'Дата создания' },
              { key: 'entity', title: 'Юридическое лицо' },
              { key: 'stage', title: 'Этап' },
              { key: 'type', title: 'Тип заявки', render: (r) => <div><Pill tone="bg-primary">{r.type}</Pill><div className="mt-1">{r.time}</div></div> },
              { key: 'executor', title: 'Исполнитель' },
              { key: 'act', title: '', render: () => (
                <div className="flex gap-1.5"><UserRound className="h-3.5 w-3.5 text-success" /><BarcodeIcon className="h-3.5 w-3.5 text-success" /><Eye className="h-3.5 w-3.5 text-primary" /><Trash2 className="h-3.5 w-3.5" /></div>
              ) },
            ]}
          />
        </Card>

        <Card title="Документы" action={<More to="/documents" />}>
          <DashTable
            rows={data.documents}
            columns={[
              { key: 'client', title: 'Клиент' },
              { key: 'phone', title: 'Номер телефона' },
              { key: 'btn', title: '', render: (r) => (
                <div className="flex flex-wrap justify-end gap-2">
                  <Link to="/documents" className="flex h-8 min-w-[110px] items-center justify-center rounded-lg bg-success px-3 text-[13px] font-semibold text-white">Документы</Link>
                  <Link to="/documents" className="flex h-8 min-w-[110px] items-center justify-center gap-1.5 rounded-lg bg-primary px-3 text-[13px] font-semibold text-white">
                    Реестр счёта <span className="flex h-4 min-w-4 items-center justify-center rounded-full bg-badge text-[11px]">{r.invoices}</span>
                  </Link>
                </div>
              ) },
            ]}
          />
        </Card>

        <Card title="Сотрудники" action={<More to="/employees">Смотреть всех</More>}>
          <DashTable
            rows={data.employees}
            columns={[
              { key: 'name', title: 'Имя' },
              { key: 'role', title: 'Роли' },
              { key: 'department', title: 'Отдел' },
              { key: 'act', title: '', render: () => (
                <div className="flex justify-end gap-2"><UserRound className="h-3.5 w-3.5 text-success" /><Pencil className="h-3.5 w-3.5 text-primary" /><Trash2 className="h-3.5 w-3.5" /></div>
              ) },
            ]}
          />
        </Card>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-2 xl:grid-cols-3">
        <Card title="CRM - заказы" action={<More to="/crm" />}>
          <DashTable
            rows={data.crm}
            columns={[
              { key: 'id', title: 'ID' },
              { key: 'customer', title: 'Заказчик' },
              { key: 'receiver', title: 'Принят' },
              { key: 'status', title: 'Статус' },
              { key: 'products', title: 'Продукты' },
            ]}
          />
        </Card>

        <Card title="DBS система" action={<More to="/dbs" />}>
          <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-1 xl:grid-cols-3">
            {data.dbs.map((d, i) => (
              <div key={d.id} className="flex flex-col gap-2">
                <p className="text-[13px]">{d.name}</p>
                <Link
                  to="/dbs"
                  className={cn(
                    'mt-auto flex h-8 items-center justify-center gap-1.5 rounded-lg text-[13px] font-semibold',
                    ['bg-primary-soft text-primary', 'bg-success-soft text-success', 'bg-warning-soft text-warning'][i % 3],
                  )}
                >
                  <Truck className="h-3.5 w-3.5" /> Доставки
                </Link>
              </div>
            ))}
          </div>
        </Card>

        <Card title="Календарь" action={<More to="/calendar">Весь календарь</More>}>
          <Week events={data.events} />
        </Card>
      </div>

      <p className="mt-6 flex items-center gap-1.5 text-[13px] text-muted">
        <Users className="h-3.5 w-3.5" /> Данные на главной демонстрационные
      </p>
    </>
  )
}
