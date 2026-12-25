import { useQuery } from '@tanstack/react-query'
import { Plus, RotateCcw, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { clientsApi } from '@/api'
import { keys, useApiMutation } from '@/hooks/queries'
import { Button } from '@/components/ui/Button'
import { Input, Select, Textarea } from '@/components/ui/Field'
import { ImageUpload } from '@/components/ui/ImageUpload'
import { BackButton, PageHeader, PageLoader } from '@/components/ui/Page'
import { PasswordInput } from '@/pages/account/Profile'

const Badge = ({ bg, children }) => <span className="flex h-6 min-w-6 items-center justify-center rounded-md px-1 text-[11px] font-black text-white" style={{ background: bg }}>{children}</span>

function Box({ title, icon, children }) {
  return (
    <section className="rounded-xl bg-white p-4">
      <h3 className="mb-3 flex items-center gap-2 text-[17px] font-bold">{icon}{title}</h3>
      <div className="space-y-3">{children}</div>
    </section>
  )
}

export default function Integrations() {
  const { id } = useParams()
  const { data: client, isLoading } = useQuery({ queryKey: [...keys.clients, 'item', id], queryFn: () => clientsApi.get(id) })
  const [f, setF] = useState(null)
  const [tg, setTg] = useState('')
  const [url, setUrl] = useState('')

  useEffect(() => {
    if (client) setF({ wbKey: '', ozonClientId: '', ozonKey: '', uzumSellerId: '', uzumDoc: null, telegramGroups: [], fargoLogin: '', fargoPassword: '', tildaName: '', tildaProduct: '', tildaUrls: [], ...client.integrations })
  }, [client])

  const save = useApiMutation((data) => clientsApi.saveIntegrations(id, data), { invalidate: [keys.clients], success: 'Интеграции сохранены' })
  if (isLoading || !f) return <PageLoader />

  const set = (k) => (v) => setF((x) => ({ ...x, [k]: v?.target ? v.target.value : v }))
  const addTg = () => { if (/^-?\d{5,}$/.test(tg.trim())) { set('telegramGroups')([...f.telegramGroups, tg.trim()]); setTg('') } }
  const addUrl = () => { if (/^https?:\/\/\S+$/.test(url.trim())) { set('tildaUrls')([...f.tildaUrls, url.trim()]); setUrl('') } }
  const name = client.director ? `${client.director.lastName} ${client.director.firstName} ${client.director.middleName}` : client.name

  return (
    <>
      <PageHeader title={`Интеграции клиента - ${name}`}>
        <BackButton to="/clients" />
        <Button onClick={() => save.mutate(f)} loading={save.isPending} className="min-w-[110px]">Сохранить</Button>
      </PageHeader>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        <Box title="Wildberries" icon={<Badge bg="#cb11ab">WB</Badge>}>
          <Textarea label="API ключ Wildberries" help="Ключ из личного кабинета WB: Настройки → Доступ к API" rows={4} value={f.wbKey} onChange={set('wbKey')} />
        </Box>
        <Box title="OZON" icon={<Badge bg="#005bff">OZ</Badge>}>
          <Textarea label="Клиент ID Ozon" help="Client-Id из настроек API Ozon Seller" rows={2} value={f.ozonClientId} onChange={set('ozonClientId')} />
          <Textarea label="API ключ Ozon" rows={2} value={f.ozonKey} onChange={set('ozonKey')} />
        </Box>
        <Box title="Uzum" icon={<Badge bg="#7000ff">U</Badge>}>
          <Input label="Продавец ID" value={f.uzumSellerId} onChange={set('uzumSellerId')} />
          <ImageUpload label="Документ" tone="purple" placeholder value={f.uzumDoc} onChange={set('uzumDoc')} />
        </Box>
        <Box title="Telegram" icon={<Badge bg="#29a9eb">TG</Badge>}>
          <div className="flex items-end gap-2">
            <Input className="flex-1" label="ID телеграм группы" value={tg} onChange={(e) => setTg(e.target.value)} placeholder="-1001234567890" />
            <Button size="icon" className="h-10 w-10" onClick={addTg} aria-label="Добавить группу"><Plus className="h-4 w-4" /></Button>
          </div>
          {f.telegramGroups.map((g) => (
            <div key={g} className="flex items-center justify-between rounded-lg bg-page px-3 py-1.5 text-xs">{g}
              <button onClick={() => set('telegramGroups')(f.telegramGroups.filter((x) => x !== g))} className="text-danger" aria-label="Удалить"><X className="h-4 w-4" /></button>
            </div>
          ))}
        </Box>
        <Box title="Fargo" icon={<Badge bg="#e31e24">F</Badge>}>
          <div className="grid gap-3 sm:grid-cols-2">
            <Input label="Логин Фарго" value={f.fargoLogin} onChange={set('fargoLogin')} />
            <PasswordInput label="Пароль Фарго" value={f.fargoPassword} onChange={set('fargoPassword')} />
          </div>
        </Box>
        <Box title="Тильда" icon={<Badge bg="#1e1d2b">T</Badge>}>
          <div className="grid gap-3 sm:grid-cols-2">
            <Input label="Наименование" required value={f.tildaName} onChange={set('tildaName')} />
            <Select label="Продукт по умолчанию" placeholder="Выбрать" value={f.tildaProduct} onChange={set('tildaProduct')} options={['Свитшот', 'Худи', 'Кроссовки', 'Футболка']} />
          </div>
          <div className="flex items-end gap-2">
            <Input className="flex-1" label="Тильда URL" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://..." />
            <Button size="icon" className="h-10 w-10" title="Очистить" onClick={() => setUrl('')}><RotateCcw className="h-4 w-4" /></Button>
            <Button size="icon" className="h-10 w-10" title="Добавить" onClick={addUrl}><Plus className="h-4 w-4" /></Button>
          </div>
          {f.tildaUrls.map((u) => (
            <div key={u} className="flex items-center justify-between gap-2 rounded-lg bg-page px-3 py-1.5 text-xs"><span className="truncate">{u}</span>
              <button onClick={() => set('tildaUrls')(f.tildaUrls.filter((x) => x !== u))} className="text-danger" aria-label="Удалить"><X className="h-4 w-4" /></button>
            </div>
          ))}
        </Box>
      </div>
    </>
  )
}
