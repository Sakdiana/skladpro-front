import { lazy, Suspense } from 'react'
import { Route, Routes } from 'react-router-dom'
import { AppSkeleton } from './components/ui/Skeleton'
import { Layout } from './components/layout/Layout'
import { RequireAuth } from './components/layout/RequireAuth'
import Login from './pages/Login'
const Dashboard = lazy(() => import('./pages/Dashboard'))
const Fbs = lazy(() => import('./pages/Fbs'))
const Placeholder = lazy(() => import('./pages/Placeholder'))
const SettingsIndex = lazy(() => import('./pages/settings/SettingsIndex'))
const SystemSettings = lazy(() => import('./pages/settings/SystemSettings'))
const Warehouses = lazy(() => import('./pages/settings/Warehouses'))
const WarehouseForm = lazy(() => import('./pages/settings/WarehouseForm'))
const Companies = lazy(() => import('./pages/settings/Companies'))
const CompanyForm = lazy(() => import('./pages/settings/CompanyForm'))
const Boxes = lazy(() => import('./pages/settings/Boxes'))
const BoxDetail = lazy(() => import('./pages/settings/BoxDetail'))
const Services = lazy(() => import('./pages/settings/Services'))
const Products = lazy(() => import('./pages/settings/Products'))
const LabelTemplate = lazy(() => import('./pages/settings/LabelTemplate'))

const Calendar = lazy(() => import('./pages/Calendar'))
const Profile = lazy(() => import('./pages/account/Profile'))
const Notifications = lazy(() => import('./pages/account/Notifications'))
const Stock = lazy(() => import('./pages/warehouse/Stock'))
const Acceptance = lazy(() => import('./pages/warehouse/Stock').then((m) => ({ default: m.Acceptance })))
const ClientsList = lazy(() => import('./pages/clients/ClientsList'))
const ClientForm = lazy(() => import('./pages/clients/ClientForm'))
const ClientView = lazy(() => import('./pages/clients/ClientView'))
const Messages = lazy(() => import('./pages/clients/Messages'))
const Directory = lazy(() => import('./pages/clients/Directory'))
const ClientProducts = lazy(() => import('./pages/clients/ClientProducts'))
const ProductForm = lazy(() => import('./pages/clients/ProductForm'))
const LinkProducts = lazy(() => import('./pages/clients/LinkProducts'))
const Integrations = lazy(() => import('./pages/clients/Integrations'))
const RequestsList = lazy(() => import('./pages/requests/RequestsList'))
const RequestWarehouses = lazy(() => import('./pages/requests/RequestWarehouses'))
const RequestTypes = lazy(() => import('./pages/requests/RequestTypes'))
const RequestTypeForm = lazy(() => import('./pages/requests/RequestTypeForm'))
const RequestTypeStages = lazy(() => import('./pages/requests/RequestTypeStages'))

const Documents = lazy(() => import('./pages/more/Documents'))
const ClientDocuments = lazy(() => import('./pages/more/Documents').then((m) => ({ default: m.ClientDocuments })))
const Employees = lazy(() => import('./pages/more/Employees'))
const Crm = lazy(() => import('./pages/more/Crm'))
const Dbs = lazy(() => import('./pages/more/Dbs'))

export default function App() {
  return (
    <Suspense fallback={<AppSkeleton />}>
    <Routes>
      <Route path="login" element={<Login />} />
      <Route element={<RequireAuth />}>
      <Route element={<Layout />}>
        <Route index element={<Dashboard />} />
        <Route path="fbs" element={<Fbs />} />

        <Route path="settings">
          <Route index element={<SettingsIndex />} />
          <Route path="system" element={<SystemSettings />} />
          <Route path="warehouses" element={<Warehouses />} />
          <Route path="warehouses/new" element={<WarehouseForm />} />
          <Route path="warehouses/:id" element={<WarehouseForm />} />
          <Route path="companies" element={<Companies />} />
          <Route path="companies/new" element={<CompanyForm />} />
          <Route path="companies/:id" element={<CompanyForm />} />
          <Route path="boxes" element={<Boxes />} />
          <Route path="boxes/:id" element={<BoxDetail />} />
          <Route path="services" element={<Services />} />
          <Route path="products" element={<Products />} />
          <Route path="label-template" element={<LabelTemplate />} />
        </Route>

        <Route path="calendar" element={<Calendar />} />
        <Route path="profile" element={<Profile />} />
        <Route path="notifications" element={<Notifications />} />

        <Route path="warehouse" element={<Stock />} />
        <Route path="warehouse/acceptance" element={<Acceptance />} />

        <Route path="clients">
          <Route index element={<ClientsList />} />
          <Route path="new" element={<ClientForm />} />
          <Route path="messages" element={<Messages />} />
          <Route path="characteristics" element={<Directory kind="characteristics" />} />
          <Route path="categories" element={<Directory kind="categories" />} />
          <Route path=":id" element={<ClientView />} />
          <Route path=":id/edit" element={<ClientForm />} />
          <Route path=":id/products" element={<ClientProducts />} />
          <Route path=":id/products/new" element={<ProductForm />} />
          <Route path=":id/products/link" element={<LinkProducts />} />
          <Route path=":id/integrations" element={<Integrations />} />
        </Route>

        <Route path="requests">
          <Route index element={<RequestsList />} />
          <Route path="warehouses" element={<RequestWarehouses />} />
          <Route path="types" element={<RequestTypes />} />
          <Route path="types/:id/form" element={<RequestTypeForm />} />
          <Route path="types/:id/stages" element={<RequestTypeStages />} />
        </Route>

        <Route path="documents" element={<Documents />} />
        <Route path="documents/:id" element={<ClientDocuments />} />
        <Route path="employees" element={<Employees />} />
        <Route path="crm" element={<Crm />} />
        <Route path="dbs" element={<Dbs />} />
        <Route path="*" element={<Placeholder title="Страница не найдена" notFound />} />
      </Route>
      </Route>
    </Routes>
    </Suspense>
  )
}
