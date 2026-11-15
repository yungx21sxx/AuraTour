import {
  mdiAccountOutline,
  mdiCalendarClockOutline,
  mdiHomeCityOutline,
  mdiHomePlusOutline,
} from '@mdi/js';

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
    icon: mdiAccountOutline,
    group: 'account',
  },
  {
    title: 'Бронирования',
    description: 'Статусы поездок и связь с менеджером.',
    to: '/lk/bookings',
    icon: mdiCalendarClockOutline,
    group: 'trips',
  },
  {
    title: 'Мои объекты',
    description: 'Жильё, которое вы сдаёте через Аура Тур.',
    to: '/lk/listings',
    icon: mdiHomeCityOutline,
    group: 'housing',
  },
  {
    title: 'Загрузить объект',
    description: 'Новое жильё для каталога.',
    to: '/lk/create-listing',
    icon: mdiHomePlusOutline,
    group: 'housing',
  },
];
