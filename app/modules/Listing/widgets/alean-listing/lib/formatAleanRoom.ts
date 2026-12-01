import type { AleanTourFlightLeg } from '#shared/types/dto/alean-tour-availability.dto';
import type { AleanTourQuotedPackage } from '~/modules/Listing/entities/listing/lib/quoteAleanTour';

type NamedService = {
  id: string;
  name: string;
  typeName: string;
};

export function formatAccommodationString(input: string): string {
  return input
    .replace(/(\d)([а-яА-Я])/g, '$1 $2')
    .replace(/\s*\+\s*/g, ' + ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function formatTourDate(value: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(value);

  if (!match) {
    return value;
  }

  return `${match[3]}.${match[2]}.${match[1]}`;
}

export function baggageLabel(included: boolean) {
  return included ? 'багаж включён' : 'без багажа';
}

export function refundLabel(refundable: boolean) {
  return refundable ? 'возвратный' : 'невозвратный';
}

export function roomsAvailableLabel(count: number): string {
  const absoluteCount = Math.abs(count);
  const lastDigit = absoluteCount % 10;
  const lastTwoDigits = absoluteCount % 100;
  let noun = 'номеров';

  if (lastDigit === 1 && lastTwoDigits !== 11) {
    noun = 'номер';
  } else if ([2, 3, 4].includes(lastDigit) && ![12, 13, 14].includes(lastTwoDigits)) {
    noun = 'номера';
  }

  return `Свободно ${count} ${noun}`;
}

export function formatMoney(value: number) {
  return `${value.toLocaleString('ru-RU')} ₽`;
}

export function tourPackageKey(tourPackage: AleanTourQuotedPackage, index: number) {
  return [
    index,
    tourPackage.tourCid,
    tourPackage.flightId,
    tourPackage.checkIn,
    tourPackage.packetName,
    tourPackage.placing,
  ].join(':');
}

export function flightLegTitle(leg: AleanTourFlightLeg) {
  return [formatTourDate(leg.date), leg.carrier, leg.flightNumber].filter(Boolean).join(' · ');
}

export function servicesWithoutMeals(services: NamedService[], meals: NamedService[] = []) {
  const mealIds = new Set(meals.map((meal) => meal.id));

  return services.filter((service) => !mealIds.has(service.id));
}
