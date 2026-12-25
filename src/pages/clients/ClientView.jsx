import { useQuery } from '@tanstack/react-query'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { clientsApi } from '@/api'
import { keys } from '@/hooks/queries'
import { Button } from '@/components/ui/Button'
import { BackButton, Card, PageHeader, PageLoader } from '@/components/ui/Page'

function Rows({ rows }) {
  return (
    <dl className="divide-y divide-line text-xs">
      {rows.map(([k, v]) => (
        <div key={k} className="grid grid-cols-[130px_1fr] gap-3 py-3 sm:grid-cols-[160px_1fr]">
          <dt className="font-semibold">{k}</dt>
          <dd>{v || '—'}</dd>
        </div>
      ))}
    </dl>
  )
}

export default function ClientView() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { data: c, isLoading } = useQuery({ queryKey: [...keys.clients, 'item', id], queryFn: () => clientsApi.get(id) })
  const { data: products } = useQuery({ queryKey: [...keys.clientProducts, id, 'count'], queryFn: () => clientsApi.products(id, { limit: 1 }) })
  if (isLoading || !c) return <PageLoader />
  const d = c.director || {}
  return (
    <>
      <PageHeader title={`Клиент - ${c.name}`}>
        <BackButton to="/clients" />
        <Button onClick={() => navigate(`/clients/${id}/edit`)}>Редактировать</Button>
      </PageHeader>
      <div className="grid gap-4 lg:grid-cols-2">
        <Card title="Информация о клиенте">
          <Rows rows={[
            ['Название', c.name], ['ИНН', c.inn], ['Адрес', c.address], ['Номер телефона', c.phone], ['Эл. почта', c.email],
            ['Директор', [d.firstName, d.lastName, d.middleName].filter(Boolean).join(' ')],
            ['Схема работы', c.schemes?.join(', ')],
            ['Кол. продуктов', <Link key="p" to={`/clients/${id}/products`} className="text-primary hover:underline">{products?.total ?? '…'}</Link>],
          ]} />
        </Card>
        <Card title="Информация о банке клиента">
          <Rows rows={[
            ['Наименование банка', c.bankName], ['Расположение банка', c.bankLocation], ['БИК банка', c.bik],
            ['ОГРНИП', c.ogrnip], ['Расчётный счёт', c.account], ['Корреспондентский счёт', c.corrAccount],
          ]} />
        </Card>
      </div>
    </>
  )
}
