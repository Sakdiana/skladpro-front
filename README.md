# SkladPro — фронтенд CRM склада

React 19 + Vite, Tailwind CSS 4, TanStack Query 5, React Router 7, axios.

## Запуск

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # сборка в dist/
```

## API и мок-данные

Все запросы идут через `src/api/client.js` (axios) и `src/api/index.js` (функции по сущностям).
Пока бэкенда нет, `VITE_USE_MOCK=true` (в `.env`) подключает мок-адаптер `src/api/mock/adapter.js`:
он эмулирует REST API и хранит данные в localStorage браузера (ключ `skladpro-mock-db-v1`, удалите его, чтобы сбросить демо-данные).

Чтобы подключить PHP-бэкенд: в `.env` поставить `VITE_USE_MOCK=false` и `VITE_API_URL=/api`.
В dev-режиме `/api` проксируется на `http://localhost:8000` (см. `vite.config.js`).

Эндпоинты, которые ожидает фронт (списки отдают `{ items, total, page, limit, pages }`, принимают `page, limit, search, sort, order`):

| Метод | Путь | Что делает |
|---|---|---|
| GET | /me | профиль |
| GET/PUT | /settings | настройки системы |
| POST | /settings/telegram/check | проверка токена бота |
| GET | /dashboard | данные главной |
| CRUD | /warehouses, /companies, /services, /products | списки и формы |
| PUT | /companies/:id/main | сделать компанию основной |
| POST | /products/:id/quantity | добавить количество |
| GET/POST | /boxes | список / создать N коробок `{count}` |
| GET | /boxes/by-number/:number | открыть коробку по номеру |
| GET/PUT/DELETE | /boxes/:id | коробка, сохранить/закрыть `{items, close}` |
| POST | /boxes/generate | сгенерировать штрихкоды `{ids}` |
| GET | /catalog/:barcode | товар по баркоду |
| GET/PUT | /label-template | шаблон этикетки |

## Структура

```
src/
  api/            axios-клиент, сервисы, мок-адаптер и демо-данные
  hooks/          хуки TanStack Query (списки с пагинацией, мутации с тостами)
  components/
    layout/       Sidebar (сворачивается, на мобильном — выезжающее меню), Header
    ui/           кнопки, поля, модалки, таблица, пагинация, загрузка картинок, штрихкод
  pages/          Главная, FBS, заглушки разделов
  pages/settings/ Настройки системы, Склады, Мои компании, Коробки, Номенклатура услуг и товара, Шаблон этикетки
```

### Эндпоинты новых разделов

| Метод | Путь | Что делает |
|---|---|---|
| PUT | /me | сохранить профиль |
| GET | /events, /employees, /stage-options | события календаря, справочники |
| GET / PUT / DELETE | /notifications, /notifications/:id/read, /notifications/:id | уведомления |
| GET | /stock | склад (фильтры status, clientId, from, to, nominal) |
| POST | /stock/transfer, /stock/accept | перенос в ячейку `{ids, cell, box}`, номинальная приёмка |
| CRUD | /clients | клиенты |
| GET/POST | /clients/messages | история / рассылка в телеграм-бот |
| PUT | /clients/:id/partners, /clients/:id/password, /clients/:id/integrations | модалки и интеграции |
| GET/POST | /clients/:id/products | продукты клиента / создать продукт с размерами |
| PUT | /clients/:id/products/bulk | цены и размеры |
| GET/PUT | /clients/:id/link-products, /link-products/:id | привязка продуктов |
| CRUD | /characteristics, /categories | справочники продуктов |
| GET/POST/DELETE | /requests | центр заявок |
| GET/PUT/POST | /request-warehouses | склады заявок |
| CRUD | /request-types (+ /settings, /fields, /stages) | типы заявок, форма, этапы |
| GET | /documents/clients | клиенты с количеством документов и неоплаченных счетов |
| GET | /clients/:id/documents | документы клиента (фильтр `type=Счёт` — реестр счетов) |
| CRUD, PUT | /documents, /documents/:id/paid | документы, отметка об оплате |
| CRUD | /employees (+ GET /employees/names) | сотрудники |
| CRUD | /crm-orders | CRM-заказы |
| CRUD, GET | /deliveries, /deliveries/stats | DBS-доставки и счётчики |

## Тесты

```bash
npm test          # один прогон всех тестов
npm run test:watch  # перезапуск при изменениях
```

Vitest + Testing Library в jsdom. Тесты работают на демо-данных (`.env.test` включает `VITE_USE_MOCK=true`), поэтому к бэку и его базе не обращаются; перед каждым тестом демо-база сбрасывается.

- `src/test/unit` — авторизация, утилиты, демо-API (пагинация, CRUD, ошибки), общие компоненты
- `src/test/pages` — каждая страница открывается без ошибок в консоли, без входа ведёт на /login
- `src/test/flows` — вход/выход, шапка, услуги, календарь, сотрудники, склад, клиенты, профиль, уведомления, формы, меню
