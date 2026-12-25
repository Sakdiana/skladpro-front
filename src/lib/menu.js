import { CalendarDays, FileText, House, Inbox, LayoutList, Truck, UsersRound, Warehouse, UserRound, PanelsTopLeft } from 'lucide-react'

export const MENU = [
  { key: 'home', label: 'Главная', to: '/', icon: House },
  { key: 'calendar', label: 'Календарь', to: '/calendar', icon: CalendarDays },
  { key: 'warehouse', label: 'Склад', to: '/warehouse', icon: Warehouse },
  { key: 'fbs', label: 'Заказы', to: '/fbs', icon: Inbox, badgeKey: 'fbsNew' },
  { key: 'requests', label: 'Центр заявок', to: '/requests', icon: LayoutList },
  { key: 'clients', label: 'Клиенты', to: '/clients', icon: UserRound },
  { key: 'documents', label: 'Документы', to: '/documents', icon: FileText },
  { key: 'employees', label: 'Сотрудники', to: '/employees', icon: UsersRound },
  { key: 'crm', label: 'CRM', to: '/crm', icon: PanelsTopLeft },
  { key: 'dbs', label: 'Доставка', to: '/dbs', icon: Truck },
]
