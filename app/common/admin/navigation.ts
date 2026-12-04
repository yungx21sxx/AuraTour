import { hasRequiredScopes, SCOPES } from '#shared/auth/scopes'

export interface AdminNavigationItem {
  title: string
  description: string
  to: string
  icon: string
  group: 'overview' | 'work' | 'management'
  scopes: readonly SCOPES[]
}

export const ADMIN_NAVIGATION_ITEMS: readonly AdminNavigationItem[] = [
  {
    title: 'Обзор',
    description: 'Все разделы панели управления.',
    to: '/admin',
    icon: 'i-lucide-layout-dashboard',
    group: 'overview',
    scopes: [SCOPES.ADMIN, SCOPES.MANAGER]
  },
  {
    title: 'Мой профиль',
    description: 'Ваши контактные данные и роль.',
    to: '/admin/user/:id',
    icon: 'i-lucide-user',
    group: 'overview',
    scopes: [SCOPES.ADMIN, SCOPES.MANAGER]
  },
  {
    title: 'Пользователи',
    description: 'Аккаунты, контактные данные и роли пользователей.',
    to: '/admin/users',
    icon: 'i-lucide-user-search',
    group: 'management',
    scopes: [SCOPES.ADMIN]
  },
  {
    title: 'Статистика',
    description: 'Показатели бронирований и активности на сайте.',
    to: '/admin/statistics',
    icon: 'i-lucide-chart-column',
    group: 'management',
    scopes: [SCOPES.ADMIN]
  },
  {
    title: 'SEO-страницы',
    description: 'Страницы направлений и настройки продвижения.',
    to: '/admin/seo-pages',
    icon: 'i-lucide-file-text',
    group: 'management',
    scopes: [SCOPES.ADMIN]
  },
  {
    title: 'Импорт объектов Alean',
    description: 'Загрузка и обновление объектов из каталога Alean.',
    to: '/admin/alean-import',
    icon: 'i-lucide-cloud-upload',
    group: 'management',
    scopes: [SCOPES.ADMIN]
  },
  {
    title: 'Цены Alean',
    description: 'Управление ценами объектов Alean.',
    to: '/admin/alean-prices',
    icon: 'i-lucide-dollar-sign',
    group: 'management',
    scopes: [SCOPES.ADMIN]
  },
  {
    title: 'Объекты на модерации',
    description: 'Проверка объектов перед публикацией в каталоге.',
    to: '/admin/moderation',
    icon: 'i-lucide-shield',
    group: 'management',
    scopes: [SCOPES.ADMIN]
  },
  {
    title: 'Бронирования',
    description: 'Заявки гостей, статусы, оплата и детали поездок.',
    to: '/admin/bookings',
    icon: 'i-lucide-clipboard-clock',
    group: 'work',
    scopes: [SCOPES.ADMIN, SCOPES.MANAGER]
  },
  {
    title: 'Туры',
    description: 'Заявки на туры с перелётом.',
    to: '/admin/tours',
    icon: 'i-lucide-plane',
    group: 'work',
    scopes: [SCOPES.ADMIN, SCOPES.MANAGER]
  },
  {
    title: 'Создать объект',
    description: 'Добавление жилья, фотографий, номеров и цен.',
    to: '/admin/create-listing',
    icon: 'i-lucide-circle-plus',
    group: 'work',
    scopes: [SCOPES.ADMIN, SCOPES.MANAGER]
  },
  {
    title: 'Найти объект',
    description: 'Поиск жилья в каталоге и переход к редактированию.',
    to: '/admin/listing-search',
    icon: 'i-lucide-map',
    group: 'work',
    scopes: [SCOPES.ADMIN, SCOPES.MANAGER]
  }
]

export function getAdminNavigationItems(
  role: string | null | undefined,
  userId?: number | null
): AdminNavigationItem[] {
  return ADMIN_NAVIGATION_ITEMS.filter(item => hasRequiredScopes(item.scopes, role)).flatMap(
    (item) => {
      if (item.to !== '/admin/user/:id')
        return [item]
      if (!userId)
        return []
      return [
        { ...item, to: `/admin/user/${userId}` }
      ]
    }
  )
}
