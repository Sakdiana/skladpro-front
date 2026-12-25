// Начальные демо-данные. Все имена и реквизиты вымышленные.

const range = (n, fn) => Array.from({ length: n }, (_, i) => fn(i))

export const MENU_ITEMS = [
  'home', 'calendar', 'warehouse', 'fbs', 'requests',
  'clients', 'documents', 'employees', 'crm', 'dbs',
]

export const catalog = [
  { barcode: '2038590377743', name: 'Зип худи Nike', color: 'Тефлис-черный', size: 'XL', article: 'NK-ZH-01', brand: 'Nike' },
  { barcode: '2038590377750', name: 'Футболка базовая', color: 'Белый', size: 'M', article: 'TB-WH-02', brand: 'Basic' },
  { barcode: '2038590377767', name: 'Джоггеры спортивные', color: 'Графит', size: 'L', article: 'JG-GR-03', brand: 'Sport' },
  { barcode: '2038590377774', name: 'Кепка бейсбольная', color: 'Синий', size: 'One size', article: 'CP-BL-04', brand: 'Cap Co' },
]

export function createSeed() {
  return {
    settings: {
      programName: 'SkladPro',
      archiveDays: 7,
      invoiceMode: 'generate',
      color: '#282735',
      telegramToken: '',
      icon: null,
      logo: null,
      illustration: null,
      smtpHost: '',
      smtpPort: '',
      imapHost: '',
      imapPort: '',
      mailUser: '',
      mailPassword: '',
      mailSender: '',
      menu: Object.fromEntries(MENU_ITEMS.map((k) => [k, true])),
    },

    profile: { id: 1, name: 'Иванов Алексей', firstName: 'Алексей', lastName: 'Иванов', middleName: '', email: 'admin@example.com', phone: '79990000000', role: 'Клиент', avatar: null },

    warehouses: [
      { id: 1, name: 'Основной склад', address: 'Москва, ул. Складская, 12', comment: 'Приёмка 9:00–18:00' },
      { id: 2, name: 'Склад FBS', address: 'Подольск, Промзона, 4', comment: '' },
    ],

    companies: [
      {
        id: 1, main: true, country: 'Россия', inn: '770000000001', currency: 'RUB', orgType: 'ИП',
        name: 'ИП Иванов Алексей Петрович', address: 'Москва, Электролитный проезд, 3',
        facsimile: null, signature: null,
        bankName: 'АО «Демо Банк»', bankLocation: 'Москва, ул. Банковская, 1', bik: '044500000',
        cardNumber: '', account: '40802810000000000001', corrAccount: '30101810000000000001',
        kpp: '0', invoiceStart: 1, actStart: 1, telegramMessage: '',
      },
    ],

    boxes: range(34, (i) => ({
      id: i + 1,
      number: `SK_${String(4895 + i).padStart(10, '0')}`,
      cell: i % 5 === 0 ? `A-${(i % 9) + 1}` : '-',
      closed: true,
      generated: false,
      items: [{ ...catalog[i % catalog.length], qty: 100, image: null }],
    })),

    services: range(24, (i) => ({
      id: i + 1,
      name: [
        'Доставка до склада Ozon за 4-6 паллет',
        'Доставка до склада Wildberries за 1-3 паллет',
        'Маркировка товара',
        'Упаковка в зип-пакет',
        'Хранение паллеты (сутки)',
        'Приёмка и пересчёт',
      ][i % 6],
      price: [7000, 5000, 15, 20, 120, 10][i % 6],
      cost: [3500, 2500, 7, 10, 60, 5][i % 6],
    })),

    products: range(23, (i) => ({
      id: i + 1,
      name: ['Короб 60x40x40', 'Короб 40x30x30', 'Зип-пакет 30x40', 'Стрейч-плёнка'][i % 4],
      price: [85, 60, 3, 450][i % 4],
      cost: [70, 45, 2, 380][i % 4],
      height: [40, 30, 0, 0][i % 4],
      width: [40, 30, 30, 0][i % 4],
      length: [60, 40, 40, 0][i % 4],
      quantity: 992 - i * 7,
    })),

    labelTemplate: {
      width: 58,
      height: 40,
      fields: ['Наименование', 'Цвет', 'Бренд', 'Артикул', 'Размер', 'ИП'],
      custom: [],
    },
  }
}

// Данные для главной страницы (только чтение)
export const dashboard = {
  stock: range(6, (i) => ({
    id: i + 1,
    barcode: '2038590377750',
    article: 'Тефлис-черный',
    client: 'Ахмедов Бахтовар Бахромович',
    cell: i % 2 ? '-' : String(i + 1),
    status: i % 2 ? 'Прибыла' : 'Отбытие',
    box: `WH-B-${19 + i}`,
    resource: `Заявка WH-R-${2185 + i}`,
    qty: 50,
    time: '18.10.2023 12:37',
  })),
  clients: range(5, (i) => ({
    id: i + 1,
    name: ['Ахмедов Бахтовар Бахромович', 'Петрова Анна Сергеевна', 'Ким Дмитрий Олегович', 'Садыков Тимур Ильдарович', 'Орлова Мария Викторовна'][i],
    phone: `7999911${String(9087 + i).padStart(4, '0')}`,
    wb: i % 3 !== 2,
    ozon: i % 2 === 0 ? 'warn' : true,
  })),
  fbs: {
    totals: { new: 15, assembly: 0, delivery: 2 },
    clients: range(5, (i) => ({ id: i + 1, name: 'ИП Ахмедов Бахтовар Бахромович', new: 6, assembly: 0, delivery: 1 + (i % 2) })),
  },
  requests: range(5, (i) => ({
    id: i + 1,
    number: `WH-R-${2995 + i}`,
    date: '13.11.2023',
    entity: 'ИП Ахмедов Бахтовар Бахромович',
    stage: 'Приемка груза',
    type: 'Разгрузка',
    time: '00:00',
    executor: 'ИП Ахмедов Бахтовар Бахромович',
  })),
  documents: range(5, (i) => ({ id: i + 1, client: 'ИП Ахмедов Бахтовар Бахромович', phone: '79777973721', invoices: 3 + i })),
  employees: range(5, (i) => ({
    id: i + 1,
    name: ['Фаррух Ниязов', 'Азизбек Умаров', 'Ольга Смирнова', 'Руслан Алиев', 'Ирина Котова'][i],
    role: i % 2 ? 'Сотрудник' : 'Водитель',
    department: 'Тех. персонал',
  })),
  crm: range(5, (i) => ({ id: 1520 + i, customer: 'Фаррух Ниязов', receiver: 'Фаррух Ниязов', status: 'Новый', products: 'Все' })),
  dbs: range(3, (i) => ({ id: i + 1, name: 'ИП Ахмедов Бахтовар Бахромович' })),
  events: [
    { id: 1, dayOffset: 3, title: 'Фаррух Ниязов', subtitle: 'Водитель' },
    { id: 2, dayOffset: 1, title: 'Азизбек Умаров', subtitle: 'Сотрудник' },
  ],
}
