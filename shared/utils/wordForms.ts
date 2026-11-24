export type WordBase = 'место' | 'отзыв' | 'гость' | 'дополнительное место' | 'год' | 'день';

function getWordForm(count: number, forms: readonly [string, string, string]): string {
  const absoluteCount = Math.abs(count);
  const lastDigit = absoluteCount % 10;
  const lastTwoDigits = absoluteCount % 100;

  if (lastDigit === 1 && lastTwoDigits !== 11) {
    return forms[0];
  }

  if ([2, 3, 4].includes(lastDigit) && ![12, 13, 14].includes(lastTwoDigits)) {
    return forms[1];
  }

  return forms[2];
}

const wordFormsMap: Record<WordBase, readonly [string, string, string]> = {
  место: ['место', 'места', 'мест'],
  отзыв: ['отзыв', 'отзыва', 'отзывов'],
  гость: ['гость', 'гостя', 'гостей'],
  'дополнительное место': ['дополнительное место', 'дополнительных места', 'дополнительных мест'],
  год: ['год', 'года', 'лет'],
  день: ['день', 'дня', 'дней'],
};

export function getWordWithProperEnding(count: number, word: WordBase): string {
  return `${count} ${getWordForm(count, wordFormsMap[word])}`;
}

export function getNightsWord(days: number): string {
  return getWordForm(days, ['ночь', 'ночи', 'ночей']);
}

export function formatDays(nights: number): string {
  return `${nights} ${getNightsWord(nights)}`;
}

export function getRoomString(numberOfRooms: number): string {
  return `${numberOfRooms} ${getWordForm(numberOfRooms, ['комната', 'комнаты', 'комнат'])}`;
}

export function getBedString(numberOfBeds: number): string {
  return `${numberOfBeds} ${getWordForm(numberOfBeds, ['кровать', 'кровати', 'кроватей'])}`;
}

export function numberToVariantsString(count: number): string {
  return `${count} ${getWordForm(count, ['вариант', 'варианта', 'вариантов'])}`;
}

export function getFoundListingsLabel(count: number, kind: 'housing' | 'tours'): string {
  const noun =
    kind === 'tours'
      ? getWordForm(count, ['тур', 'тура', 'туров'])
      : getWordForm(count, ['вариант жилья', 'варианта жилья', 'вариантов жилья']);

  return `Найдено ${count} ${noun}`;
}

export function getPlacesString(count: number): string {
  return getWordWithProperEnding(count, 'место');
}
