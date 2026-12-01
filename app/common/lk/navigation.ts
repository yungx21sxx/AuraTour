
export interface LkNavigationItem {
  title: string;
  description: string;
  to: string;
  icon: string;
  group: 'account' | 'trips' | 'housing';
}

export const LK_NAVIGATION_ITEMS: readonly LkNavigationItem[] = [
  {
    title: 'Мой профиль',
    description: 'Имя, телефон и почта аккаунта.',
    to: '/lk/profile',
    icon: 'i-lucide-user',
    group: 'account',
  },
  {
    title: 'Бронирования',
    description: 'Статусы поездок и связь с менеджером.',
    to: '/lk/bookings',
    icon: 'i-lucide-calendar-clock',
    group: 'trips',
  },
  {
    title: 'Мои объекты',
    description: 'Жильё, которое вы сдаёте через Аура Тур.',
    to: '/lk/listings',
    icon: 'i-lucide-building',
    group: 'housing',
  },
  {
    title: 'Загрузить объект',
    description: 'Новое жильё для каталога.',
    to: '/lk/create-listing',
    icon: 'i-lucide-house-plus',
    group: 'housing',
  },
];
