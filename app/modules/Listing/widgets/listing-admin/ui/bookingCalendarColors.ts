export const bookingCalendarColors = [
  {
    id: 'PENDING',
    label: 'В ожидании',
    swatch: 'bg-orange-400 ring-2 ring-orange-700',
    main: '#c2410c',
    container: '#fb923c',
    onContainer: '#431407',
  },
  {
    id: 'CONFIRMED',
    label: 'Подтверждено',
    swatch: 'bg-green-400 ring-2 ring-green-700',
    main: '#15803d',
    container: '#4ade80',
    onContainer: '#052e16',
  },
  {
    id: 'CANCELLED',
    label: 'Отменено',
    swatch: 'bg-red-400 ring-2 ring-red-700',
    main: '#b91c1c',
    container: '#f87171',
    onContainer: '#450a0a',
  },
  {
    id: 'COMPLETED',
    label: 'Завершено',
    swatch: 'bg-blue-400 ring-2 ring-blue-700',
    main: '#1d4ed8',
    container: '#60a5fa',
    onContainer: '#172554',
  },
  {
    id: 'LANDLORD_CREATED',
    label: 'Закрыто владельцем',
    swatch: 'bg-violet-300 ring-2 ring-violet-700',
    main: '#6d28d9',
    container: '#c4b5fd',
    onContainer: '#2e1065',
  },
  {
    id: 'CLOSED',
    label: 'Закрытые даты',
    swatch: 'bg-slate-400 ring-2 ring-slate-700',
    main: '#334155',
    container: '#94a3b8',
    onContainer: '#0f172a',
  },
] as const;

export function bookingCalendarId(booking: { status: string; isLandlordCreated?: boolean }) {
  if (booking.isLandlordCreated) return 'LANDLORD_CREATED';
  return booking.status || 'PENDING';
}
