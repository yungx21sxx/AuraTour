import { getNightsWord } from '#shared/utils/wordForms';

export { getNightsWord } from '#shared/utils/wordForms';

export function formatDate(date: Date) {
  return new Date(date).toLocaleDateString('ru-RU', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

export function beautifyDate(dateInput: Date | null): string {
  if (!dateInput) {
    return '';
  }

  const date = new Date(dateInput);
  if (Number.isNaN(date.getTime())) {
    return '';
  }

  const now = new Date();
  const dateFormatter = new Intl.DateTimeFormat('ru-RU', {
    month: 'short',
    day: 'numeric',
    year: now.getFullYear() === date.getFullYear() ? undefined : 'numeric',
  });

  return dateFormatter.format(date).replace('.', '');
}

export function getNightsBetweenCount(startDate: Date, endDate: Date): number {
  const start = new Date(startDate);
  const end = new Date(endDate);
  const oneDay = 24 * 60 * 60 * 1000;

  return Math.round((end.getTime() - start.getTime()) / oneDay);
}

export function getNightsBetweenWord(startDate: Date, endDate: Date) {
  return getNightsWord(getNightsBetweenCount(startDate, endDate));
}
