
export function getStatusText(status: string) {
  switch (status) {
    case 'PENDING':
      return 'В ожидании';
    case 'CONFIRMED':
      return 'Подтверждено';
    case 'CANCELLED':
      return 'Отменено';
    case 'COMPLETED':
      return 'Завершено';
    default:
      return 'Неизвестно';
  }
}

export function getStatusIcon(status: string) {
  switch (status) {
    case 'PENDING':
      return 'i-lucide-clock';
    case 'CONFIRMED':
      return 'i-lucide-circle-check';
    case 'CANCELLED':
      return 'i-lucide-ban';
    case 'COMPLETED':
      return 'i-lucide-circle-check';
    default:
      return 'i-lucide-circle-question-mark';
  }
}

export function getStatusColor(status: string) {
  switch (status) {
    case 'PENDING':
      return 'orange';
    case 'CONFIRMED':
      return 'green';
    case 'CANCELLED':
      return 'red';
    case 'COMPLETED':
      return 'blue';
    default:
      return 'grey';
  }
}

export function getAleanPaymentStatusText(status: string) {
  switch (status) {
    case 'WAITING_PREPAYMENT':
      return 'Ожидает предоплату';
    case 'PREPAID_OR_WAITING_MAIN':
      return 'Внесена предоплата';
    case 'PAID_FULL':
      return 'Полностью оплачено';
    case 'CANCELLED':
      return 'Отменено';
    default:
      return '';
  }
}

export function beautifyDates(dateInput: Date | string): string {
  const date = new Date(dateInput);
  const now = new Date();
  const dateFormatter = new Intl.DateTimeFormat('ru-RU', {
    month: 'short',
    day: 'numeric',
    year: now.getFullYear() === date.getFullYear() ? undefined : 'numeric',
  });
  return dateFormatter.format(date).replace('.', '');
}
