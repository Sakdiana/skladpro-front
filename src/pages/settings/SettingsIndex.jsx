import { Boxes, Building2, ClipboardList, Cog, FileBadge, ReceiptText, Warehouse } from 'lucide-react'
import { Link } from 'react-router-dom'
import { PageHeader } from '@/components/ui/Page'

const tiles = [
  { to: 'system', label: 'Настройки системы', icon: Cog },
  { to: 'warehouses', label: 'Склады', icon: Warehouse },
  { to: 'companies', label: 'Мои компании', icon: Building2 },
  { to: 'boxes', label: 'Коробки', icon: Boxes },
  { to: 'services', label: 'Нм. услуг', icon: ReceiptText },
  { to: 'products', label: 'Нм. Товара', icon: ClipboardList },
  { to: 'label-template', label: 'Шаблон этикетки товаров по умолчанию', icon: FileBadge },
]

export default function SettingsIndex() {
  return (
    <>
      <PageHeader title="Настройки" />
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-7">
        {tiles.map(({ to, label, icon: Icon }) => (
          <Link
            key={to}
            to={to}
            className="flex min-h-[88px] flex-col items-center justify-center gap-2 rounded-xl bg-white px-3 py-4 text-center text-[14px] transition hover:-translate-y-0.5 hover:shadow-md hover:shadow-primary/10"
          >
            <Icon className="h-5 w-5 text-primary" strokeWidth={1.5} />
            <span className="leading-snug">{label}</span>
          </Link>
        ))}
      </div>
    </>
  )
}
